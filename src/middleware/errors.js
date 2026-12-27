const config = require('../config');
const HttpError = require('../utils/HttpError');
const { invalidCsrfTokenError } = require('./csrf');

function notFound(req, res, next) {
  next(new HttpError(404, 'Page not found'));
}

function describe(err) {
  if (err === invalidCsrfTokenError) {
    return { status: 403, message: 'This form has expired. Go back, reload the page and try again.' };
  }
  const status = err.statusCode || err.status || 500;
  if (err instanceof HttpError || status < 500) return { status, message: err.message };
  // Unexpected errors may contain internal details, so visitors never see them.
  return { status, message: 'Something went wrong. Please try again.' };
}

// Express recognises error handlers by their four parameters.
function errorHandler(err, req, res, next) {
  const { status, message } = describe(err);
  if (status >= 500 && !config.isTest) console.error(err);
  if (res.headersSent) return next(err);

  res.status(status);
  if (req.accepts(['html', 'json']) === 'json') return res.json({ error: message });
  return res.render('error', { title: 'Error', status, message });
}

module.exports = { notFound, errorHandler };
