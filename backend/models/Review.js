const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "fromModel",
    },
    fromModel: {
      type: String,
      required: true,
      enum: ["Client", "Freelancer"],
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "toModel",
    },
    toModel: {
      type: String,
      required: true,
      enum: ["Client", "Freelancer"],
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Review", reviewSchema);
