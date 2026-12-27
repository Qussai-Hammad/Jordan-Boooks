const Book = require('../models/book');
const Order = require('../models/order');
const HttpError = require('../utils/HttpError');
const cartService = require('./cart');

const { STATES } = Order;

/** Throws when the cart cannot be bought as it is. */
function assertCanBuy({ items }) {
  if (!items.length) throw new HttpError(400, 'Your cart is empty');
  const short = items.find(({ book, quantity }) => quantity > book.instock);
  if (short) {
    throw new HttpError(409, `Only ${short.book.instock} left in stock of "${short.book.name}"`);
  }
}

/** Freezes the current cart and its prices into an unpaid order. */
async function createPendingOrder(userId) {
  const cart = await cartService.getCart(userId);
  assertCanBuy(cart);
  return Order.create({
    user: userId,
    total: cart.total,
    items: cart.items.map(({ book, quantity }) => ({
      book: book._id,
      name: book.name,
      author: book.author,
      image: book.image,
      price: book.price,
      quantity,
    })),
  });
}

async function releaseStock(items) {
  for (const { book, quantity } of items) {
    await Book.updateOne({ _id: book }, { $inc: { instock: quantity } });
  }
}

/** Takes every item out of stock, or none of them. */
async function reserveStock(items) {
  const reserved = [];
  try {
    for (const item of items) {
      const { modifiedCount } = await Book.updateOne(
        { _id: item.book, instock: { $gte: item.quantity } },
        { $inc: { instock: -item.quantity } },
      );
      if (!modifiedCount) throw new HttpError(409, `"${item.name}" has just sold out`);
      reserved.push(item);
    }
  } catch (error) {
    await releaseStock(reserved);
    throw error;
  }
}

/**
 * Reserves stock, takes the payment and accepts the order, at most once.
 *
 * takePayment() must throw when no money was taken. If it cannot tell, the error
 * needs `outcomeUnknown: true`: the order then stays in Processing with its stock
 * reserved, so that a person can check the payment.
 */
async function completeOrder(order, takePayment) {
  const claimed = await Order.findOneAndUpdate(
    { _id: order._id, state: STATES.PENDING },
    { state: STATES.PROCESSING },
    { returnDocument: 'after' },
  );
  if (!claimed) throw new HttpError(409, 'This order has already been submitted');

  const reopen = () => Order.updateOne({ _id: claimed._id }, { state: STATES.PENDING });

  try {
    await reserveStock(claimed.items);
  } catch (error) {
    await reopen();
    throw error;
  }

  try {
    await takePayment();
  } catch (error) {
    if (!error.outcomeUnknown) {
      await releaseStock(claimed.items);
      await reopen();
    }
    throw error;
  }

  claimed.state = STATES.ACCEPTED;
  await claimed.save();
  await cartService.removeBooks(
    claimed.user,
    claimed.items.map((item) => item.book),
  );
  return claimed;
}

module.exports = { assertCanBuy, createPendingOrder, completeOrder };
