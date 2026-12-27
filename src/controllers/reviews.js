const Book = require('../models/book');
const Review = require('../models/review');
const HttpError = require('../utils/HttpError');
const { reviewSchema, validate } = require('../utils/validation');

async function create(req, res) {
  const { id } = req.params;
  if (!(await Book.exists({ _id: id }))) throw new HttpError(404, 'That book does not exist');

  const { value, error } = validate(reviewSchema, req.body?.review);
  if (error) {
    req.flash('error', error);
    return res.redirect(`/books/${id}`);
  }
  const review = await Review.create({ ...value, user: req.user._id });
  await Book.updateOne({ _id: id }, { $push: { reviews: review._id } });
  req.flash('success', 'Your review has been added');
  return res.redirect(`/books/${id}`);
}

async function destroy(req, res) {
  const { id, reviewId } = req.params;
  const review = await Review.findById(reviewId);
  const belongsToBook = await Book.exists({ _id: id, reviews: reviewId });
  if (!review || !belongsToBook) throw new HttpError(404, 'That review does not exist');
  if (!review.user.equals(req.user._id)) {
    throw new HttpError(403, 'You can only delete your own reviews');
  }

  await Book.updateOne({ _id: id }, { $pull: { reviews: reviewId } });
  await review.deleteOne();
  req.flash('success', 'Your review has been deleted');
  res.redirect(`/books/${id}`);
}

module.exports = { create, destroy };
