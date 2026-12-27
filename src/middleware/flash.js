/**
 * One-time messages that survive a redirect.
 * req.flash(type, message) stores one; req.flash(type) returns and clears them.
 */
module.exports = function flash(req, res, next) {
  req.flash = (type, message) => {
    const stored = req.session.flash?.[type] ?? [];
    if (message !== undefined) {
      req.session.flash = { ...req.session.flash, [type]: [...stored, message] };
    } else if (stored.length) {
      delete req.session.flash[type];
    }
    return stored;
  };
  next();
};
