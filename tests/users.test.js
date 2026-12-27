const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

before(h.start);
after(h.stop);
beforeEach(h.clear);

test('several people can register', async () => {
  for (const name of ['sara', 'omar', 'lina']) {
    const res = await h.browser().post('/register', h.registration(name));
    assert.equal(res.status, 302);
    assert.equal(res.headers.location, '/books');
  }
  assert.equal(await h.User.countDocuments(), 3);
});

test('registration explains what is wrong and keeps the typed values', async () => {
  const client = h.browser();
  const short = await client.post('/register', { ...h.registration('sara'), password: 'short' });
  assert.equal(short.status, 400);
  assert.match(short.text, /at least 8 characters/);
  assert.match(short.text, /value="sara@example.com"/);
  assert.doesNotMatch(short.text, /value="short"/);

  await client.post('/register', h.registration('sara'));
  const name = await client.post('/register', { ...h.registration('sara'), email: 'x@example.com' });
  assert.equal(name.status, 409);
  assert.match(name.text, /username is already taken/);
  const email = await client.post('/register', { ...h.registration('omar'), email: 'SARA@example.com' });
  assert.equal(email.status, 409);
  assert.match(email.text, /email is already registered/);
});

test('nobody can register as an administrator', async () => {
  await h.browser().post('/register', { ...h.registration('sara'), isAdmin: 'true' });
  assert.equal((await h.User.findOne({ username: 'sara' })).isAdmin, false);
});

test('login returns to the requested page, and logout works', async () => {
  await h.signedIn('sara');
  const client = h.browser();
  assert.equal((await client.get('/mycart')).headers.location, '/login');
  const login = await client.post('/login', { username: 'sara', password: h.PASSWORD });
  assert.equal(login.headers.location, '/mycart');
  assert.match((await client.get('/mycart')).text, /Welcome back/);

  assert.equal((await client.post('/logout')).headers.location, '/books');
  assert.match((await client.get('/books')).text, /You have been logged out/);
  assert.equal((await client.get('/mycart')).status, 302);
});

test('login rejects wrong passwords and query operators', async () => {
  await h.signedIn('sara');
  const client = h.browser();
  const wrong = await client.post('/login', { username: 'sara', password: 'wrong password' });
  assert.equal(wrong.headers.location, '/login');
  assert.match((await client.get('/login')).text, /Password or username is incorrect/);
  const attack = await client.post('/login', { 'username[$ne]': 'x', password: h.PASSWORD });
  assert.equal(attack.headers.location, '/login');
  assert.equal((await client.get('/mycart')).headers.location, '/login');
});

test('forms without a CSRF token are rejected', async () => {
  const res = await h.browser().postWithoutToken('/register', h.registration('sara'));
  assert.equal(res.status, 403);
  assert.equal(await h.User.countDocuments(), 0);
});
