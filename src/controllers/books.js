const Book = require('../models/book');
const HttpError = require('../utils/HttpError');
const { bookSchema, validate } = require('../utils/validation');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findBook(id) {
  const book = await Book.findById(id);
  if (!book) throw new HttpError(404, 'That book does not exist');
  return book;
}

async function home(req, res) {
  const books = await Book.find().sort({ createdAt: -1 }).limit(10);
  res.render('home', { title: 'Home', books });
}

async function index(req, res) {
  const search = typeof req.query.name === 'string' ? req.query.name.trim() : '';
  const filter = search ? { name: { $regex: escapeRegex(search), $options: 'i' } } : {};
  const books = await Book.find(filter).sort({ createdAt: -1 });
  res.render('books/index', { title: 'Books', books, search });
}

async function show(req, res) {
  const book = await Book.findById(req.params.id)
    .populate({ path: 'reviews', populate: 'user' })
    .populate('admin');
  if (!book) throw new HttpError(404, 'That book does not exist');
  const ratings = book.reviews.map((review) => review.rating);
  const averageRating = ratings.length
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : null;
  res.render('books/show', { title: book.name, book, averageRating });
}

function newForm(req, res) {
  res.render('books/new', { title: 'New book', book: {}, formError: null });
}

async function create(req, res) {
  const { value, error } = validate(bookSchema, req.body?.book);
  if (error) {
    return res.status(400).render('books/new', { title: 'New book', book: value, formError: error });
  }
  const book = await Book.create({ ...value, admin: req.user._id });
  req.flash('success', 'The book has been added');
  return res.redirect(`/books/${book._id}`);
}

async function editForm(req, res) {
  const book = await findBook(req.params.id);
  res.render('books/edit', { title: 'Edit book', book, formError: null });
}

async function update(req, res) {
  const book = await findBook(req.params.id);
  const { value, error } = validate(bookSchema, req.body?.book);
  if (error) {
    return res.status(400).render('books/edit', {
      title: 'Edit book',
      book: { ...value, _id: book._id },
      formError: error,
    });
  }
  await book.set(value).save();
  req.flash('success', 'The book has been updated');
  return res.redirect(`/books/${book._id}`);
}

async function destroy(req, res) {
  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) throw new HttpError(404, 'That book does not exist');
  req.flash('success', 'The book has been deleted');
  res.redirect('/books');
}

module.exports = { home, index, show, newForm, create, editForm, update, destroy };
