const errorHandler = require("../utils/errorHandler.js");

// Use after isAuthenticatedUser
const authorizeAdmin = (req, res, next) => {
  if (req.user?.type !== "ADMIN") return next(new errorHandler("Admins only", 403));
  next();
};

module.exports = { authorizeAdmin };
