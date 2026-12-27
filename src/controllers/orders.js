const Order = require('../models/order');
const HttpError = require('../utils/HttpError');

const { STATES } = Order;
const submitted = { state: { $ne: STATES.PENDING } };

async function mine(req, res) {
  const orders = await Order.find({ user: req.user._id, ...submitted }).sort({ createdAt: -1 });
  res.render('orders/mine', { title: 'My orders', orders });
}

async function all(req, res) {
  const orders = await Order.find(submitted).sort({ createdAt: -1 }).populate('user');
  res.render('orders/all', { title: 'The orders', orders });
}

async function markDelivered(req, res) {
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, state: STATES.ACCEPTED },
    { state: STATES.DELIVERED },
  );
  if (!order) throw new HttpError(404, 'There is no such order waiting for delivery');
  req.flash('success', 'The order has been marked as delivered');
  res.redirect('/theorders');
}

module.exports = { mine, all, markDelivered };
