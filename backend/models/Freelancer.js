const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const freelancerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // Do not return password by default
    },
    role: {
      type: String,
      default: "freelancer",
    },
    dateOfBirth: { type: Date },
    phoneNumber: { type: String, trim: true },
    address: { type: String, trim: true },
    profileImage: { type: String, trim: true },
    resetPasswordOtp: String,
    resetPasswordOtpExpire: Date,
    freelancerProfile: {
      skills: { type: [String], default: [] },
      experience: { type: String, enum: ["Beginner", "Intermediate", "Expert"], default: "Beginner" },
      portfolioLink: { type: String, trim: true },
      resumeLink: { type: String, trim: true },
      shortBio: { type: String, trim: true, maxlength: 500 },
      preferredCategory: { type: String, trim: true },
      availability: { type: String, enum: ["Full-time", "Part-time", "Freelance"], default: "Freelance" },
      expectedRate: { type: Number, min: 0 },
    },
    portfolio: [
      {
        title: { type: String, trim: true },
        description: { type: String, trim: true },
        imageUrl: { type: String, trim: true },
        projectLink: { type: String, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    walletBalance: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// --------------- Middleware ---------------

// Hash the password before saving (only if modified)
freelancerSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// --------------- Instance Methods ---------------

/**
 * Compare a candidate password with the hashed password in the database.
 * @param {string} candidatePassword - Plain-text password to compare.
 * @returns {Promise<boolean>}
 */
freelancerSchema.methods.matchPassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("Freelancer", freelancerSchema);
