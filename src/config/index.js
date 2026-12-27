const path = require('node:path');

// Values already set in the real environment win over the .env file.
require('dotenv').config({ path: path.join(__dirname, '../../.env'), quiet: true });

const { env } = process;
const isProduction = env.NODE_ENV === 'production';

function requiredInProduction(name, developmentValue) {
  if (env[name]) return env[name];
  if (isProduction) throw new Error(`The ${name} environment variable is required in production`);
  return developmentValue;
}

const paypalEnvironment = env.PAYPAL_ENV || 'sandbox';
if (!['sandbox', 'live'].includes(paypalEnvironment)) {
  throw new Error('PAYPAL_ENV must be "sandbox" or "live"');
}

module.exports = {
  isProduction,
  isTest: env.NODE_ENV === 'test',
  port: Number(env.PORT) || 5000,
  dbUrl: requiredInProduction('DB_URL', 'mongodb://127.0.0.1:27017/jordan-books'),
  sessionSecret: requiredInProduction('SESSION_SECRET', 'development-only-secret'),
  paypal: {
    clientId: env.PAYPAL_CLIENT_ID || '',
    clientSecret: env.PAYPAL_CLIENT_SECRET || '',
    baseUrl:
      paypalEnvironment === 'live'
        ? 'https://api-m.paypal.com'
        : 'https://api-m.sandbox.paypal.com',
  },
};
