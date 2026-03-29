const jwt = require("jsonwebtoken");

/**
 * Generate a signed JWT for the given user ID and role.
 * @param {string} id - The user's MongoDB _id.
 * @param {string} role - The user's role (client or freelancer).
 * @returns {string} Signed JWT token.
 */
const generateToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

module.exports = generateToken;
