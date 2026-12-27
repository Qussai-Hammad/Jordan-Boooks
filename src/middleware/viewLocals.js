const { formatDate } = require('../utils/dates');
const { formatPrice } = require('../utils/money');
const { generateToken } = require('./csrf');

/** Values and helpers that every template can use. */
module.exports = function viewLocals(req, res, next) {
  res.locals.currentUser = req.user ?? null;
  res.locals.path = req.path;
  res.locals.formatDate = formatDate;
  res.locals.formatPrice = formatPrice;
  // Called lazily so that messages survive redirects, and so that visitors
  // only get a session once a page really needs one.
  res.locals.takeFlash = (type) => req.flash(type);
  res.locals.csrfToken = () => generateToken(req);
  next();
};
