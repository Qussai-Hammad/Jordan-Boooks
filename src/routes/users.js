const express = require('express');
const { rateLimit } = require('express-rate-limit');
const config = require('../config');
const users = require('../controllers/users');
const HttpError = require('../utils/HttpError');

const router = express.Router();

// Slows down password guessing.
const limitAttempts = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => config.isTest,
  handler: (req, res, next) =>
    next(new HttpError(429, 'Too many attempts. Please try again in 15 minutes.')),
});

router.route('/register').get(users.registerForm).post(limitAttempts, users.register);
router.route('/login').get(users.loginForm).post(limitAttempts, users.login);
router.post('/logout', users.logout);

module.exports = router;
