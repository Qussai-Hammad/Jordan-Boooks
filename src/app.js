const path = require('node:path');
const express = require('express');
const ejsMate = require('ejs-mate');
const methodOverride = require('method-override');
const mongoose = require('mongoose');
const morgan = require('morgan');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');

const config = require('./config');
const passport = require('./config/passport');
const { csrfProtection } = require('./middleware/csrf');
const { notFound, errorHandler } = require('./middleware/errors');
const flash = require('./middleware/flash');
const securityHeaders = require('./middleware/securityHeaders');
const viewLocals = require('./middleware/viewLocals');
const routes = require('./routes');

const ROOT = path.join(__dirname, '..');
const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Builds the Express app. Mongoose must already be connected. */
function createApp() {
  const app = express();

  app.engine('ejs', ejsMate);
  app.set('view engine', 'ejs');
  app.set('views', path.join(ROOT, 'views'));
  // One reverse proxy (Heroku, nginx...) sits in front of the app in production.
  if (config.isProduction) app.set('trust proxy', 1);

  app.use(securityHeaders);
  if (!config.isTest) app.use(morgan(config.isProduction ? 'combined' : 'dev'));

  app.use(express.static(path.join(ROOT, 'public')));
  app.use('/vendor/bootstrap', express.static(path.join(ROOT, 'node_modules/bootstrap/dist')));
  app.use('/vendor/icons', express.static(path.join(ROOT, 'node_modules/bootstrap-icons/font')));
  app.use('/vendor/fonts', express.static(path.join(ROOT, 'node_modules/@fontsource-variable')));

  app.use(express.urlencoded({ extended: true }));
  app.use(methodOverride('_method'));
  app.use(
    session({
      name: 'jordan-books.sid',
      secret: config.sessionSecret,
      resave: false,
      saveUninitialized: false,
      store: MongoStore.create({
        client: mongoose.connection.getClient(),
        dbName: mongoose.connection.name,
        ttl: ONE_WEEK_MS / 1000,
      }),
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.isProduction,
        maxAge: ONE_WEEK_MS,
      },
    }),
  );
  app.use(flash);
  app.use(passport.initialize());
  app.use(passport.session());
  app.use(viewLocals);
  app.use(csrfProtection);

  app.use(routes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
