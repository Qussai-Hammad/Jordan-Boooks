const passport = require('passport');
const { errors: authErrors } = require('passport-local-mongoose');
const User = require('../models/user');
const { registerSchema, loginSchema, validate } = require('../utils/validation');

const DUPLICATE_KEY = 11000;

function registerForm(req, res) {
  res.render('users/register', { title: 'Register', values: {}, formError: null });
}

function duplicateMessage(error) {
  if (error instanceof authErrors.UserExistsError) return 'That username is already taken';
  if (error.code !== DUPLICATE_KEY) return null;
  return error.keyPattern?.email
    ? 'That email is already registered'
    : 'That username is already taken';
}

async function register(req, res, next) {
  const { value, error } = validate(registerSchema, req.body);
  const fail = (status, formError) =>
    res.status(status).render('users/register', { title: 'Register', values: value, formError });
  if (error) return fail(400, error);

  const { password, ...details } = value;
  let user;
  try {
    user = await User.register(new User(details), password);
  } catch (registerError) {
    const message = duplicateMessage(registerError);
    if (!message) throw registerError;
    return fail(409, message);
  }

  return req.login(user, (loginError) => {
    if (loginError) return next(loginError);
    req.flash('success', 'Welcome to Jordan Books!');
    return res.redirect('/books');
  });
}

function loginForm(req, res) {
  res.render('users/login', { title: 'Login' });
}

function login(req, res, next) {
  const { value, error } = validate(loginSchema, req.body);
  if (error) {
    req.flash('error', error);
    return res.redirect('/login');
  }
  req.body = value;
  // Passport replaces the session on login, so remember this first.
  const returnTo = req.session.returnTo || '/books';

  return passport.authenticate('local', (authError, user, info) => {
    if (authError) return next(authError);
    if (!user) {
      req.flash('error', info.message);
      return res.redirect('/login');
    }
    return req.login(user, (loginError) => {
      if (loginError) return next(loginError);
      req.flash('success', 'Welcome back');
      return res.redirect(returnTo);
    });
  })(req, res, next);
}

function logout(req, res, next) {
  req.logout((error) => {
    if (error) return next(error);
    req.flash('success', 'You have been logged out');
    return res.redirect('/books');
  });
}

module.exports = { registerForm, register, loginForm, login, logout };
