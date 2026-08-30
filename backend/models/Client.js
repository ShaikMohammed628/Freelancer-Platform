const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const clientSchema = new mongoose.Schema(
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
      default: "client",
    },
    dateOfBirth: { type: Date },
    phoneNumber: { type: String, trim: true },
    address: { type: String, trim: true },
    profileImage: { type: String, trim: true },
    resetPasswordOtp: String,
    resetPasswordOtpExpire: Date,
    walletBalance: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

// --------------- Middleware ---------------

// Hash the password before saving (only if modified)
clientSchema.pre("save", async function () {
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
clientSchema.methods.matchPassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model("Client", clientSchema);
