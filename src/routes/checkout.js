const express = require('express');
const checkout = require('../controllers/checkout');

const router = express.Router();

router.get('/', checkout.show);
router.post('/test', checkout.placeTestOrder);
router.post('/paypal', checkout.createPaypalOrder);
router.post('/paypal/:paypalOrderId/capture', checkout.capturePaypalOrder);

module.exports = router;
