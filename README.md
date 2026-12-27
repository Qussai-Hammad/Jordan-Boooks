# Jordan Books

An online bookstore built with Express, MongoDB and EJS. Visitors can search books, review them, fill a cart and pay with PayPal. Administrators manage the books and the orders.

## Getting started

You need Node.js 22 or newer and MongoDB. To run MongoDB in a container:

```sh
podman run -d --name jordan-books-mongo -p 127.0.0.1:27017:27017 -v jordan-books-data:/data/db docker.io/library/mongo:6
```

Then:

```sh
npm install
cp .env.example .env
npm start
```

Open http://localhost:5000 and register. To make your account an administrator:

```sh
npm run make-admin -- your-username
```

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Starts the app |
| `npm run dev` | Starts the app and restarts it when a file changes |
| `npm run seed` | Adds sample books for testing |
| `npm test` | Runs the tests (needs MongoDB; uses its own `jordan-books-test` database) |
| `npm run lint` | Checks the code style |

## Settings

Settings are environment variables, or lines in `.env`. See [.env.example](.env.example). With `NODE_ENV=production`, `DB_URL` and `SESSION_SECRET` are required and the site must be served over HTTPS.

## Structure

```
src/
  config/       settings and Passport
  controllers/  one function per page or action
  middleware/   login checks, CSRF, security headers, errors
  models/       Mongoose models
  routes/       URLs
  services/     cart, orders and PayPal
  utils/        validation, money, errors
views/          EJS templates
public/         CSS and browser scripts
tests/          automated tests
```

## Orders

An order is `Pending` until it is paid, then `Accepted`, then `Delivered`. If PayPal's answer is lost, the order stays in `Processing` (shown as "Checking payment") with its stock reserved. Look up its PayPal order number to see whether the customer paid.
