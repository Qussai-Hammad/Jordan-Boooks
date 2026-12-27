const express = require('express');
const cart = require('../controllers/cart');
const validateId = require('../middleware/params');

const router = express.Router();
router.param('bookId', validateId);

router.get('/', cart.show);
router.route('/items/:bookId').post(cart.add).delete(cart.remove);

module.exports = router;
