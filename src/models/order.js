const mongoose = require('mongoose');

const { Schema } = mongoose;

const STATES = {
  PENDING: 'Pending', // checkout started, not paid
  PROCESSING: 'Processing', // payment being taken, or its outcome is unknown
  ACCEPTED: 'Accepted', // paid, waiting for delivery
  DELIVERED: 'Delivered',
};

const orderSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // A copy of each book, so later edits or deletions never change old orders.
    items: [
      {
        _id: false,
        book: { type: Schema.Types.ObjectId, ref: 'Book', required: true },
        name: { type: String, required: true },
        author: { type: String, required: true },
        image: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    total: { type: Number, required: true, min: 0 },
    state: { type: String, enum: Object.values(STATES), default: STATES.PENDING },
    paypalOrderId: { type: String, index: true },
  },
  { timestamps: true },
);

// Abandoned checkouts remove themselves after a week.
orderSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 7 * 24 * 60 * 60, partialFilterExpression: { state: STATES.PENDING } },
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.STATES = STATES;
