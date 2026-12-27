const mongoose = require('mongoose');
const HttpError = require('../utils/HttpError');

/** router.param() callback: malformed ids are "not found", not a server error. */
module.exports = function validateId(req, res, next, id) {
  if (!mongoose.isObjectIdOrHexString(id)) throw new HttpError(404, 'Page not found');
  next();
};
