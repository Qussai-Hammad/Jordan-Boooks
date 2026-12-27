const express = require('express');
const books = require('../controllers/books');
const reviews = require('../controllers/reviews');
const { requireAdmin, requireLogin } = require('../middleware/auth');
const validateId = require('../middleware/params');

const router = express.Router();
router.param('id', validateId);
router.param('reviewId', validateId);

router.route('/').get(books.index).post(requireAdmin, books.create);
router.get('/new', requireAdmin, books.newForm);
router
  .route('/:id')
  .get(books.show)
  .put(requireAdmin, books.update)
  .delete(requireAdmin, books.destroy);
router.get('/:id/edit', requireAdmin, books.editForm);

router.post('/:id/reviews', requireLogin, reviews.create);
router.delete('/:id/reviews/:reviewId', requireLogin, reviews.destroy);

module.exports = router;
