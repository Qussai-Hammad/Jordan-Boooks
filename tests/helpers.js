process.env.NODE_ENV = 'test';
process.env.DB_URL = process.env.TEST_DB_URL || 'mongodb://127.0.0.1:27017/jordan-books-test';
process.env.PAYPAL_ENV = 'sandbox';
process.env.PAYPAL_CLIENT_ID = '';
process.env.PAYPAL_CLIENT_SECRET = '';

const mongoose = require('mongoose');
const supertest = require('supertest');
const config = require('../src/config');
const createApp = require('../src/app');
const Book = require('../src/models/book');
const Order = require('../src/models/order');
const Review = require('../src/models/review');
const User = require('../src/models/user');

const MODELS = [Book, Order, Review, User];
const PASSWORD = 'correct horse';
let app;

async function start() {
  await mongoose.connect(config.dbUrl, { serverSelectionTimeoutMS: 5000 });
  // The tests erase their database, so refuse to touch any other one.
  if (!mongoose.connection.name.endsWith('-test')) {
    throw new Error('The test database name must end in "-test"');
  }
  await mongoose.connection.dropDatabase();
  await Promise.all(MODELS.map((model) => model.syncIndexes()));
  app = createApp();
}

async function stop() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

const clear = () => Promise.all(MODELS.map((model) => model.deleteMany({})));

/** A browser with its own cookies that fills in the CSRF field like a real form. */
function browser() {
  const agent = supertest.agent(app);
  const token = async () => {
    const page = await agent.get('/login');
    return page.text.match(/name="_csrf" value="([^"]+)"/)[1];
  };
  return {
    get: (url) => agent.get(url),
    // Get the token first: a request picks up its cookies when it is created.
    post: async (url, fields = {}) => {
      const _csrf = await token();
      return agent.post(url).type('form').send({ _csrf, ...fields });
    },
    postJson: async (url) => {
      const _csrf = await token();
      return agent.post(url).set('Accept', 'application/json').set('X-CSRF-Token', _csrf);
    },
    postWithoutToken: (url, fields = {}) => agent.post(url).type('form').send(fields),
  };
}

const registration = (username) => ({
  username,
  email: `${username}@example.com`,
  location: 'Amman',
  password: PASSWORD,
});

async function signedIn(username, { isAdmin = false } = {}) {
  const client = browser();
  await client.post('/register', registration(username));
  client.user = await User.findOneAndUpdate({ username }, { isAdmin }, { returnDocument: 'after' });
  return client;
}

const bookFields = (changes = {}) => ({
  name: 'Clean Code',
  author: 'Robert Martin',
  image: 'https://example.com/cover.png',
  about: 'A book about code',
  price: 19.99,
  instock: 3,
  ...changes,
});

const createBook = (changes) => Book.create(bookFields(changes));

module.exports = {
  start, stop, clear, browser, signedIn, registration, bookFields, createBook,
  config, PASSWORD, Book, Order, Review, User,
};
