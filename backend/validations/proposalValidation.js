const { body } = require("express-validator");

const validate = (validations) => async (req, res, next) => {
  for (const validation of validations) {
    await validation.run(req);
  }
  next();
};

/**
 * Validation rules for submitting a proposal.
 */
const submitProposalValidation = validate([
  body("job")
    .notEmpty()
    .withMessage("Job ID is required")
    .isMongoId()
    .withMessage("Invalid Job ID"),

  body("bidAmount")
    .notEmpty()
    .withMessage("Bid amount is required")
    .isNumeric()
    .withMessage("Bid amount must be a number")
    .custom((value) => value >= 1)
    .withMessage("Bid amount must be at least 1"),

  body("coverLetter").trim().notEmpty().withMessage("Cover letter is required"),

  body("estimatedDelivery")
    .trim()
    .notEmpty()
    .withMessage("Estimated delivery time is required"),

  body("skillsMatch")
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage("Skills match must be a percentage between 0 and 100"),

  body("portfolioReference")
    .optional()
    .isURL()
    .withMessage("Portfolio reference must be a valid URL"),
]);

module.exports = { submitProposalValidation };
