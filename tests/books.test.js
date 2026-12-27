const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

before(h.start);
after(h.stop);
beforeEach(h.clear);

const form = (changes) =>
  Object.fromEntries(Object.entries(h.bookFields(changes)).map(([k, v]) => [`book[${k}]`, v]));

test('public pages load', async () => {
  const client = h.browser();
  const book = await h.createBook();
  for (const url of ['/', '/books', `/books/${book._id}`, '/login', '/register',
    '/vendor/bootstrap/css/bootstrap.min.css', '/vendor/bootstrap/js/bootstrap.bundle.min.js',
    '/vendor/icons/bootstrap-icons.min.css', '/vendor/fonts/literata/index.css',
    '/vendor/fonts/figtree/index.css', '/images/tatreez.svg', '/images/favicon.svg', '/javascripts/app.js', '/stylesheets/app.css', '/javascripts/checkout.js']) {
    assert.equal((await client.get(url)).status, 200, url);
  }
});

test('unknown pages and malformed ids are 404', async () => {
  const client = h.browser();
  for (const url of ['/nope', '/books/nope', '/books/62776cc9140c26f85f22350a']) {
    assert.equal((await client.get(url)).status, 404, url);
  }
});

test('search is case-insensitive and treats special characters as text', async () => {
  await h.createBook();
  await h.createBook({ name: 'C++ (Basics)' });
  const client = h.browser();
  const search = async (name) => (await client.get('/books').query({ name })).text;
  assert.match(await search('clean'), /Clean Code/);
  assert.doesNotMatch(await search('clean'), /Basics/);
  assert.match(await search('c++ ('), /Basics/);
  assert.match(await search('.*'), /No books match/);
  assert.match(await search('.*'), /See all books/);
  assert.match(await search('clean'), /value="clean"/);
  assert.equal((await client.get('/books?name[$ne]=x')).status, 200);
});

test('administrators can add, edit and delete books', async () => {
  const admin = await h.signedIn('boss', { isAdmin: true });
  assert.equal((await admin.get('/books/new')).status, 200);
  const created = await admin.post('/books', form());
  const book = await h.Book.findOne();
  assert.equal(created.headers.location, `/books/${book._id}`);
  assert.match((await admin.get(`/books/${book._id}`)).text, /boss/);

  assert.match((await admin.get(`/books/${book._id}/edit`)).text, /value="Clean Code"/);
  await admin.post(`/books/${book._id}?_method=PUT`, form({ name: 'Cleaner Code', price: 5.5 }));
  const updated = await h.Book.findById(book._id);
  assert.equal(updated.name, 'Cleaner Code');
  assert.equal(updated.price, 5.5);

  await admin.post(`/books/${book._id}/reviews`, { 'review[rating]': 5, 'review[body]': 'Great' });
  assert.equal(await h.Review.countDocuments(), 1);
  await admin.post(`/mycart/items/${book._id}`);
  assert.match((await admin.get('/')).text, /cart-count">1</);
  await admin.post(`/books/${book._id}?_method=DELETE`);
  assert.equal((await h.User.findOne()).cart.length, 0);
  assert.equal(await h.Book.countDocuments(), 0);
  assert.equal(await h.Review.countDocuments(), 0);
});

test('invalid books are not saved', async () => {
  const admin = await h.signedIn('boss', { isAdmin: true });
  const bad = await admin.post('/books', form({ price: -1, image: 'javascript:alert(1)' }));
  assert.equal(bad.status, 400);
  assert.match(bad.text, /value="Clean Code"/);
  assert.equal((await admin.post('/books')).status, 400);
  assert.equal(await h.Book.countDocuments(), 0);

  const book = await h.createBook();
  const edit = await admin.post(`/books/${book._id}?_method=PUT`, form({ name: '' }));
  assert.equal(edit.status, 400);
  assert.match(edit.text, new RegExp(`/books/${book._id}\\?_method=PUT`));
});

test('customers cannot manage books or see all orders', async () => {
  const book = await h.createBook();
  const customer = await h.signedIn('sara');
  const visitor = h.browser();
  for (const [client, status] of [[customer, 403], [visitor, 302]]) {
    for (const url of ['/books/new', `/books/${book._id}/edit`, '/theorders']) {
      assert.equal((await client.get(url)).status, status, url);
    }
    assert.equal((await client.post('/books', form())).status, status);
    assert.equal((await client.post(`/books/${book._id}?_method=PUT`, form())).status, status);
    assert.equal((await client.post(`/books/${book._id}?_method=DELETE`)).status, status);
  }
  assert.equal(await h.Book.countDocuments(), 1);
});

test('reviews need a rating and can only be deleted by their author', async () => {
  const book = await h.createBook();
  const url = `/books/${book._id}`;
  const sara = await h.signedIn('sara');
  const omar = await h.signedIn('omar');

  await sara.post(`${url}/reviews`, { 'review[rating]': 0, 'review[body]': 'Hm' });
  assert.match((await sara.get(url)).text, /Please choose a star rating/);
  assert.equal(await h.Review.countDocuments(), 0);

  await sara.post(`${url}/reviews`, { 'review[rating]': 4, 'review[body]': '<script>x</script>' });
  const page = (await omar.get(url)).text;
  assert.match(page, /&lt;script&gt;x/);
  const review = await h.Review.findOne();
  const remove = `${url}/reviews/${review._id}?_method=DELETE`;
  assert.equal((await omar.post(remove)).status, 403);
  assert.equal(await h.Review.countDocuments(), 1);
  assert.equal((await sara.post(remove)).status, 302);
  assert.equal(await h.Review.countDocuments(), 0);
  assert.equal((await h.Book.findById(book._id)).reviews.length, 0);
});
