const Review = require("../models/Review");
const Freelancer = require("../models/Freelancer");
const Client = require("../models/Client");
const Job = require("../models/Job");

// @desc    Create a new review
// @route   POST /api/reviews
// @access  Private
const createReview = async (req, res) => {
  const { to, toModel, job, rating, comment } = req.body;

  try {
    const jobExists = await Job.findById(job);
    if (!jobExists) {
        return res.status(404).json({ message: "Job not found" });
    }

    const review = await Review.create({
      from: req.user._id,
      fromModel: req.user.role === "client" ? "Client" : "Freelancer",
      to,
      toModel,
      job,
      rating,
      comment,
    });

    // Update average rating for the recipient
    const TargetModel = toModel === "Freelancer" ? Freelancer : Client;
    const recipient = await TargetModel.findById(to);
    
    if (recipient) {
      const reviews = await Review.find({ to, toModel });
      const avg = reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;
      recipient.averageRating = avg;
      await recipient.save();
    }

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get reviews for a specific user
// @route   GET /api/reviews/:userId
// @access  Public
const getReviewsForUser = async (req, res) => {
  const { userId } = req.params;
  const { role } = req.query; // 'Freelancer' or 'Client'

  try {
    const reviews = await Review.find({ to: userId, toModel: role })
      .populate("from", "name")
      .populate("job", "title skillsRequired")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { createReview, getReviewsForUser };
