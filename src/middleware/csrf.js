const { csrfSync } = require('csrf-sync');

const { csrfSynchronisedProtection, generateToken, invalidCsrfTokenError } = csrfSync({
  getTokenFromRequest: (req) => req.body?._csrf || req.get('x-csrf-token'),
});

module.exports = {
  csrfProtection: csrfSynchronisedProtection,
  generateToken,
  invalidCsrfTokenError,
};
