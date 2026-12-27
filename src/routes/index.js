const express = require('express');
const { requireAdmin, requireLogin } = require('../middleware/auth');

const router = express.Router();

router.get('/', require('../controllers/books').home);
router.use('/', require('./users'));
router.use('/books', require('./books'));
router.use('/mycart', requireLogin, require('./cart'));
router.use('/checkout', requireLogin, require('./checkout'));
router.get('/myorders', requireLogin, require('../controllers/orders').mine);
router.use('/theorders', requireAdmin, require('./orders'));

module.exports = router;
