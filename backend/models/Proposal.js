const mongoose = require("mongoose");

const proposalSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: [true, "Job reference is required"],
    },
    freelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Freelancer",
      required: [true, "Freelancer reference is required"],
    },
    bidAmount: {
      type: Number,
      required: [true, "Bid amount is required"],
      min: [1, "Bid amount must be at least 1"],
    },
    coverLetter: {
      type: String,
      required: [true, "Cover letter is required"],
      trim: true,
    },
    estimatedDelivery: {
      type: String,
      required: [true, "Estimated delivery time is required"],
      trim: true, // e.g., "2 weeks", "3 days"
    },
    skillsMatch: {
      type: Number, // Percentage match (0-100) or count
      min: 0,
      max: 100,
      default: 0,
    },
    portfolioReference: {
      type: String,
      trim: true, // Specific portfolio link for this proposal
    },
    status: {
      type: String,
      enum: ["Pending", "Accepted", "Rejected"],
      default: "Pending",
    },
    isSeen: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent a freelancer from submitting multiple proposals for the same job
proposalSchema.index({ job: 1, freelancer: 1 }, { unique: true });

module.exports = mongoose.model("Proposal", proposalSchema);