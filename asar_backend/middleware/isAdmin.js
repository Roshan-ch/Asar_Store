// Allow access only to users with the "admin" role
const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin privileges are required.",
    });
  }
  next();
};

module.exports = isAdmin;
