/** An error whose message is safe to show to the visitor. */
class HttpError extends Error {
  constructor(statusCode, message, options) {
    super(message, options);
    this.name = 'HttpError';
    this.statusCode = statusCode;
  }
}

module.exports = HttpError;
