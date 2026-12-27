const User = require('../models/user');
const { sumLines } = require('../utils/money');

/** The user's cart with full book documents. Deleted books are left out. */
async function getCart(userId) {
  const user = await User.findById(userId).populate('cart.book');
  const items = user.cart
    .filter((line) => line.book)
    .map(({ book, quantity }) => ({ book, quantity }));
  const total = sumLines(items.map(({ book, quantity }) => ({ price: book.price, quantity })));
  return { items, total };
}

/** Adds one copy. Returns false when the cart already holds all copies in stock. */
async function addBook(userId, book) {
  if (book.instock < 1) return false;

  const added = await User.updateOne(
    { _id: userId, 'cart.book': { $ne: book._id } },
    { $push: { cart: { book: book._id, quantity: 1 } } },
  );
  if (added.modifiedCount) return true;

  const increased = await User.updateOne(
    { _id: userId, cart: { $elemMatch: { book: book._id, quantity: { $lt: book.instock } } } },
    { $inc: { 'cart.$.quantity': 1 } },
  );
  return increased.modifiedCount === 1;
}

function removeBooks(userId, bookIds) {
  return User.updateOne({ _id: userId }, { $pull: { cart: { book: { $in: bookIds } } } });
}

module.exports = { getCart, addBook, removeBooks };
