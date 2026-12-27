const { after, afterEach, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const realFetch = global.fetch;
before(h.start);
after(h.stop);
beforeEach(h.clear);
afterEach(() => {
  global.fetch = realFetch;
  Object.assign(h.config.paypal, { clientId: '', clientSecret: '' });
  h.config.isProduction = false;
});

const stock = async (book) => (await h.Book.findById(book._id)).instock;
const add = (client, book) => client.post(`/mycart/items/${book._id}`);

/** Replaces PayPal. `capture` returns [status, body] or throws. */
function fakePaypal(capture) {
  Object.assign(h.config.paypal, { clientId: 'id', clientSecret: 'secret' });
  const calls = { created: [], captures: 0 };
  global.fetch = async (url, options) => {
    const json = (status, body) => new Response(JSON.stringify(body), { status });
    if (url.endsWith('/oauth2/token')) return json(200, { access_token: 'token' });
    if (url.endsWith('/capture')) {
      calls.captures += 1;
      return json(...(await capture()));
    }
    calls.created.push(JSON.parse(options.body));
    return json(201, { id: `PAYPAL${calls.created.length}` });
  };
  return calls;
}
const captured = (status) => [201, { purchase_units: [{ payments: { captures: [{ status }] } }] }];

test('two customers can have the same book, limited by stock', async () => {
  const book = await h.createBook({ price: 0.1, instock: 3 });
  const sara = await h.signedIn('sara');
  const omar = await h.signedIn('omar');
  for (let i = 0; i < 4; i += 1) await add(sara, book);
  await add(omar, book);

  assert.equal((await h.User.findById(sara.user._id)).cart[0].quantity, 3);
  assert.match((await sara.get('/mycart')).text, /\$0\.30/);
  assert.match((await omar.get('/mycart')).text, /\$0\.10/);

  await sara.post(`/mycart/items/${book._id}?_method=DELETE`);
  assert.match((await sara.get('/mycart')).text, /Your cart is empty/);
  assert.equal((await h.User.findById(omar.user._id)).cart.length, 1);
});

test('a test order goes from cart to delivery', async () => {
  const book = await h.createBook();
  const sara = await h.signedIn('sara');
  const omar = await h.signedIn('omar');
  const admin = await h.signedIn('boss', { isAdmin: true });
  await add(sara, book);
  await add(sara, book);
  assert.match((await sara.get('/checkout')).text, /Place test order/);
  assert.equal((await sara.post('/checkout/test')).headers.location, '/myorders');

  assert.equal(await stock(book), 1);
  assert.match((await sara.get('/mycart')).text, /Your cart is empty/);
  await h.Book.deleteOne({ _id: book._id });
  const mine = (await sara.get('/myorders')).text;
  assert.match(mine, /Clean Code/);
  assert.match(mine, /\$39\.98/);
  assert.match(mine, /Accepted/);
  assert.match((await omar.get('/myorders')).text, /You have no orders yet/);

  assert.match((await admin.get('/theorders')).text, /sara@example.com/);
  const order = await h.Order.findOne();
  assert.equal((await sara.post(`/theorders/${order._id}`)).status, 403);
  await admin.post(`/theorders/${order._id}`);
  assert.match((await sara.get('/myorders')).text, /Delivered/);
});

test('checkout refuses empty carts and sold-out books', async () => {
  const book = await h.createBook({ instock: 1 });
  const sara = await h.signedIn('sara');
  assert.equal((await sara.get('/checkout')).headers.location, '/mycart');
  await add(sara, book);
  await h.Book.updateOne({ _id: book._id }, { instock: 0 });
  assert.equal((await sara.post('/checkout/test')).status, 409);
  assert.equal(await h.Order.countDocuments(), 0);
});

test('only one of two simultaneous buyers gets the last copy', async () => {
  const book = await h.createBook({ instock: 1 });
  const buyers = [await h.signedIn('sara'), await h.signedIn('omar')];
  for (const buyer of buyers) await add(buyer, book);
  const results = await Promise.all(buyers.map((buyer) => buyer.post('/checkout/test')));
  assert.deepEqual(results.map((r) => r.status).sort(), [302, 409]);
  assert.equal(await stock(book), 0);
  assert.equal(await h.Order.countDocuments({ state: 'Accepted' }), 1);
});

test('test orders are impossible in production or with PayPal set up', async () => {
  const sara = await h.signedIn('sara');
  await add(sara, await h.createBook());
  h.config.isProduction = true;
  assert.equal((await sara.post('/checkout/test')).status, 404);
  assert.match((await sara.get('/checkout')).text, /Payments are not available/);
  h.config.isProduction = false;
  fakePaypal(() => captured('COMPLETED'));
  assert.equal((await sara.post('/checkout/test')).status, 404);
  assert.match((await sara.get('/checkout')).text, /client-id=id&/);
});

test('PayPal charges the server-side total exactly once', async () => {
  const calls = fakePaypal(() => captured('COMPLETED'));
  const book = await h.createBook();
  const sara = await h.signedIn('sara');
  const omar = await h.signedIn('omar');
  await add(sara, book);
  const created = await sara.postJson('/checkout/paypal');
  assert.deepEqual(created.body, { id: 'PAYPAL1' });
  assert.deepEqual(calls.created[0].purchase_units[0].amount, { currency_code: 'USD', value: '19.99' });
  assert.match((await sara.get('/myorders')).text, /You have no orders yet/);

  const url = '/checkout/paypal/PAYPAL1/capture';
  assert.equal((await omar.postJson(url)).status, 404);
  const results = await Promise.all([sara.postJson(url), sara.postJson(url)]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal(calls.captures, 1);
  assert.equal(await stock(book), 2);
  assert.equal((await h.Order.findOne()).state, 'Accepted');
});

test('a declined payment gives the stock back and can be retried', async () => {
  let answer = [422, { name: 'UNPROCESSABLE_ENTITY', details: [{ issue: 'INSTRUMENT_DECLINED' }] }];
  fakePaypal(() => answer);
  const book = await h.createBook();
  const sara = await h.signedIn('sara');
  await add(sara, book);
  await sara.postJson('/checkout/paypal');
  const declined = await sara.postJson('/checkout/paypal/PAYPAL1/capture');
  assert.equal(declined.status, 402);
  assert.match(declined.body.error, /not been charged/);
  assert.equal(await stock(book), 3);

  answer = captured('COMPLETED');
  assert.equal((await sara.postJson('/checkout/paypal/PAYPAL1/capture')).status, 200);
  assert.equal(await stock(book), 2);
});

test('an unknown payment result is kept for checking', async () => {
  fakePaypal(() => { throw new Error('connection lost'); });
  const book = await h.createBook();
  const sara = await h.signedIn('sara');
  await add(sara, book);
  await sara.postJson('/checkout/paypal');
  const res = await sara.postJson('/checkout/paypal/PAYPAL1/capture');
  assert.equal(res.status, 502);
  assert.match(res.body.error, /do not pay again/);
  assert.equal(await stock(book), 2);
  assert.match((await sara.get('/myorders')).text, /Checking payment/);
});

test('JSON requests without a login get a JSON error', async () => {
  const res = await h.browser().postJson('/checkout/paypal');
  assert.equal(res.status, 401);
  assert.match(res.body.error, /log in/);
});
