const jwt = require("jsonwebtoken");
const Client = require("../models/Client");
const Freelancer = require("../models/Freelancer");

/**
 * Protect routes — verify JWT and attach user to req.user.
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for Bearer token in Authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Not authorized, no token" });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Attach user to request (exclude password) based on role
    if (decoded.role === "client") {
      req.user = await Client.findById(decoded.id);
    } else if (decoded.role === "freelancer") {
      req.user = await Freelancer.findById(decoded.id);
    }

    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "User not found" });
    }

    next();
  } catch (error) {
    return res
      .status(401)
      .json({ success: false, message: "Not authorized, token invalid" });
  }
};

module.exports = { protect };
