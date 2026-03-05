function ensureAuth(req, res, next) {
  if (!req.session.user) {
    req.session.error = "Please log in to continue.";
    return res.redirect("/login");
  }
  return next();
}

function ensureGuest(req, res, next) {
  if (req.session.user) {
    return res.redirect("/dashboard");
  }
  return next();
}

module.exports = {
  ensureAuth,
  ensureGuest
};
