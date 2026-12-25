// Sets req.user when a valid login cookie is present, but never blocks the request.
// Used on public pages that can be personalised (recommendations, view tracking).
const jwt = require("jsonwebtoken");

const optionalAuth = (req, res, next) => {
  const { token } = req.cookies || {};
  if (token) {
    try {
      const d = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { userid: d.userid, email: d.email, username: d.username, type: d.type };
    } catch (_) {
      // invalid or expired token: continue as a guest
    }
  }
  next();
};

module.exports = { optionalAuth };
