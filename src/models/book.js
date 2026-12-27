const mongoose = require('mongoose');
const Review = require('./review');
const User = require('./user');

const { Schema } = mongoose;

const bookSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    about: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    instock: { type: Number, required: true, min: 0 },
    reviews: [{ type: Schema.Types.ObjectId, ref: 'Review' }],
    admin: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

bookSchema.post('findOneAndDelete', async (book) => {
  if (!book) return;
  await Review.deleteMany({ _id: { $in: book.reviews } });
  await User.updateMany({ 'cart.book': book._id }, { $pull: { cart: { book: book._id } } });
});

module.exports = mongoose.model('Book', bookSchema);
