const Book = require('../models/book');
const cartService = require('../services/cart');
const HttpError = require('../utils/HttpError');

async function show(req, res) {
  const cart = await cartService.getCart(req.user._id);
  res.render('cart/show', { title: 'My cart', cart });
}

async function add(req, res) {
  const book = await Book.findById(req.params.bookId);
  if (!book) throw new HttpError(404, 'That book does not exist');

  if (await cartService.addBook(req.user._id, book)) {
    req.flash('success', `"${book.name}" has been added to your cart`);
  } else {
    req.flash('error', `There are no more copies of "${book.name}" in stock`);
  }
  res.redirect('/books');
}

async function remove(req, res) {
  await cartService.removeBooks(req.user._id, [req.params.bookId]);
  req.flash('success', 'The book has been removed from your cart');
  res.redirect('/mycart');
}

module.exports = { show, add, remove };
