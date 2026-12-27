const helmet = require('helmet');
const config = require('../config');

const PAYPAL = ['https://*.paypal.com', 'https://*.paypalobjects.com'];

module.exports = helmet({
  contentSecurityPolicy: {
    directives: {
      scriptSrc: ["'self'", ...PAYPAL],
      connectSrc: ["'self'", ...PAYPAL],
      frameSrc: PAYPAL,
      // The PayPal SDK injects inline styles.
      styleSrc: ["'self'", "'unsafe-inline'"],
      // Book covers are links to images on other sites.
      imgSrc: ["'self'", 'data:', 'https:', 'http:'],
      upgradeInsecureRequests: config.isProduction ? [] : null,
    },
  },
  // PayPal pays in a pop-up window that has to talk to this page.
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
});
