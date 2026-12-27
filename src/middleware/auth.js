const HttpError = require('../utils/HttpError');

function requireLogin(req, res, next) {
  if (req.isAuthenticated()) return next();
  if (req.accepts(['html', 'json']) === 'json') {
    throw new HttpError(401, 'Please log in first');
  }
  // Only pages can be revisited after login; a POST cannot be replayed.
  if (req.method === 'GET') req.session.returnTo = req.originalUrl;
  req.flash('error', 'Please log in first');
  return res.redirect('/login');
}

function requireAdmin(req, res, next) {
  if (!req.isAuthenticated()) return requireLogin(req, res, next);
  if (!req.user.isAdmin) throw new HttpError(403, 'Only administrators can do that');
  return next();
}

module.exports = { requireLogin, requireAdmin };
