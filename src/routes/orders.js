const express = require('express');
const orders = require('../controllers/orders');
const validateId = require('../middleware/params');

const router = express.Router();
router.param('id', validateId);

router.get('/', orders.all);
router.post('/:id', orders.markDelivered);

module.exports = router;
