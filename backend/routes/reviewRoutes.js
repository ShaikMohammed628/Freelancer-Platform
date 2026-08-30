const express = require("express");
const router = express.Router();
const { createReview, getReviewsForUser } = require("../controllers/reviewController");
const { protect } = require("../middleware/authMiddleware");

// Create review (protected)
router.post("/", protect, createReview);

// Get reviews (public)
router.get("/:userId", getReviewsForUser);

module.exports = router;
