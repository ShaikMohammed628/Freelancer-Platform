const { body } = require("express-validator");

const validate = (validations) => async (req, res, next) => {
  for (const validation of validations) {
    await validation.run(req);
  }
  next();
};

/**
 * Validation rules for creating a job.
 */
const createJobValidation = validate([
  body("title").trim().notEmpty().withMessage("Job title is required"),

  body("description").trim().notEmpty().withMessage("Job description is required"),

  body("budget")
    .notEmpty()
    .withMessage("Budget is required")
    .isNumeric()
    .withMessage("Budget must be a number")
    .custom((value) => value >= 1)
    .withMessage("Budget must be at least 1"),

  body("category").trim().notEmpty().withMessage("Category is required"),
  
  body("experienceLevel")
    .optional()
    .isIn(["0-1 years", "1-2 years", "3-4 years", "5+ years"])
    .withMessage("Experience level must be 0-1 years, 1-2 years, 3-4 years, or 5+ years"),

  body("personalDetails")
    .optional()
    .trim()
    .isString()
    .withMessage("Personal details must be a string"),

  body("workType")
    .trim()
    .notEmpty()
    .withMessage("Work type is required")
    .isIn(["Remote", "Hybrid", "On-site"])
    .withMessage("Work type must be Remote, Hybrid, or On-site"),

  body("deadline")
    .notEmpty()
    .withMessage("Deadline is required")
    .isISO8601()
    .withMessage("Deadline must be a valid date"),
    
  body("freelancersNeeded")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Freelancers needed must be at least 1"),

  body("contactPreference")
    .optional()
    .isIn(["Platform Chat", "Email", "Phone"])
    .withMessage("Invalid contact preference"),

  body("detailedDescription").trim().notEmpty().withMessage("Detailed requirements are required"),
  body("referenceLink").optional({ checkFalsy: true }).isURL().withMessage("Invalid URL format"),

  body("skillsRequired")
    .isArray({ min: 1 })
    .withMessage("At least one required skill is needed"),
]);

module.exports = { createJobValidation };
