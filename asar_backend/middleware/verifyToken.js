const jwt = require('jsonwebtoken');
const User = require('../model/userModel');

// Verify JWT from HTTP-only cookie or Authorization: Bearer <token> header
const verifyToken = async (req, res, next) => {
  let token = req.cookies.token;

  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      message: 'Access denied. Please sign in first.',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Fetch current user role from database so role changes take effect immediately
    const user = await User.findById(decoded.id).select('_id name email role');
    if (!user) {
      return res.status(401).json({
        message: 'User account not found.',
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: 'Invalid or expired token.',
    });
  }
};

module.exports = verifyToken;