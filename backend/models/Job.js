const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Job title is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Job short description is required"],
      trim: true,
      maxlength: 300,
    },
    detailedDescription: {
      type: String,
      trim: true,
    },
    budget: {
      type: Number,
      required: [true, "Budget is required"],
      min: [1, "Budget must be at least 1"],
    },
    deadline: {
      type: Date,
    },
    category: {
      type: String,
      trim: true,
      required: [true, "Project category is required"],
    },
    experienceLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Expert"],
      default: "Intermediate",
    },
    freelancersNeeded: {
      type: Number,
      default: 1,
      min: 1,
    },
    workType: {
      type: String,
      enum: ["Remote", "Hybrid", "On-site"],
      default: "Remote",
    },
    skillsRequired: {
      type: [String],
      default: [],
    },
    referenceLink: {
      type: String,
      trim: true,
    },
    contactPreference: {
      type: String,
      enum: ["Platform Chat", "Email", "Phone"],
      default: "Platform Chat",
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Job", jobSchema);