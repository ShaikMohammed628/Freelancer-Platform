const { body } = require("express-validator");

/**
 * Wraps an array of express-validator checks into a single middleware.
 * Required for Express 5 compatibility.
 */
const validate = (validations) => async (req, res, next) => {
  for (const validation of validations) {
    await validation.run(req);
  }
  next();
};

/**
 * Validation rules for user registration.
 */
const registerValidation = validate([
  body("name").trim().notEmpty().withMessage("Name is required"),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please enter a valid email"),

  body("password")
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters"),

  body("role")
    .trim()
    .notEmpty()
    .withMessage("Role is required")
    .isIn(["freelancer", "client"])
    .withMessage("Role must be either freelancer or client"),
]);

/**
 * Validation rules for user login.
 */
const loginValidation = validate([
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please enter a valid email"),

  body("password").notEmpty().withMessage("Password is required"),
]);

module.exports = { registerValidation, loginValidation };
