const config = require('../config');
const Order = require('../models/order');
const cartService = require('../services/cart');
const orderService = require('../services/orders');
const paypal = require('../services/paypal');
const HttpError = require('../utils/HttpError');

// Lets developers try the whole shop without a PayPal account.
const testOrdersAllowed = () => !config.isProduction && !paypal.isConfigured();

async function show(req, res) {
  const cart = await cartService.getCart(req.user._id);
  try {
    orderService.assertCanBuy(cart);
  } catch (error) {
    req.flash('error', error.message);
    return res.redirect('/mycart');
  }
  return res.render('cart/checkout', {
    title: 'Payment',
    cart,
    paypalClientId: paypal.isConfigured() ? config.paypal.clientId : null,
    testOrdersAllowed: testOrdersAllowed(),
  });
}

async function createPaypalOrder(req, res) {
  if (!paypal.isConfigured()) throw new HttpError(503, 'Payments are not available right now');
  const order = await orderService.createPendingOrder(req.user._id);
  order.paypalOrderId = await paypal.createOrder(order);
  await order.save();
  res.status(201).json({ id: order.paypalOrderId });
}

async function capturePaypalOrder(req, res) {
  const { paypalOrderId } = req.params;
  const order = await Order.findOne({ paypalOrderId, user: req.user._id });
  if (!order) throw new HttpError(404, 'That order does not exist');

  await orderService.completeOrder(order, () => paypal.captureOrder(paypalOrderId));
  req.flash('success', 'Thank you! Your order has been placed.');
  res.json({ redirect: '/myorders' });
}

async function placeTestOrder(req, res) {
  if (!testOrdersAllowed()) throw new HttpError(404, 'Page not found');
  const order = await orderService.createPendingOrder(req.user._id);
  await orderService.completeOrder(order, async () => {});
  req.flash('success', 'Test order placed. No payment was taken.');
  res.redirect('/myorders');
}

module.exports = { show, createPaypalOrder, capturePaypalOrder, placeTestOrder };
