const { validationResult } = require("express-validator");
const crypto = require("crypto");
const Client = require("../models/Client");
const Freelancer = require("../models/Freelancer");
const generateToken = require("../utils/generateToken");
const sendEmail = require("../utils/sendEmail");

// ─────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────
const registerUser = async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ success: false, errors: errors.array() });
    }

    const { name, email, password, role } = req.body;
    const reqRole = role.toLowerCase();

    // Check if user already exists in either collection to prevent duplicates
    const existingClient = await Client.findOne({ email });
    const existingFreelancer = await Freelancer.findOne({ email });
    if (existingClient || existingFreelancer) {
      return res
        .status(400)
        .json({ success: false, message: "Email already registered" });
    }

    let user;
    if (reqRole === "client") {
      user = await Client.create({
        name,
        email,
        password,
        role: "client"
      });
    } else if (reqRole === "freelancer") {
      user = await Freelancer.create({
        name,
        email,
        password,
        role: "freelancer"
      });
    } else {
      return res.status(400).json({ success: false, message: "Invalid role specified" });
    }

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role),
      },
    });
  } catch (error) {
    console.error("Register Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Login user & return token
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────
const loginUser = async (req, res) => {
  try {
    // Check validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res
        .status(400)
        .json({ success: false, errors: errors.array() });
    }

    const { email, password, role } = req.body;
    if (!role) {
      return res.status(400).json({ success: false, message: "Role is required for login" });
    }

    const reqRole = role.toLowerCase();
    let user;

    if (reqRole === "client") {
       user = await Client.findOne({ email }).select("+password");
    } else if (reqRole === "freelancer") {
       user = await Freelancer.findOne({ email }).select("+password");
    } else {
       return res.status(400).json({ success: false, message: "Invalid role specified" });
    }

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    // Compare passwords
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id, user.role),
      },
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Get current logged-in user profile
// @route   GET /api/auth/me
// @access  Private
// ─────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    // req.user is already populated by the protect middleware
    res.status(200).json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    console.error("GetMe Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
// ─────────────────────────────────────────────
const updateProfile = async (req, res) => {
  try {
    const { role } = req.user;

    if (role === "freelancer") {
      const user = await Freelancer.findById(req.user._id);
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }

      const {
        name,
        dateOfBirth,
        phoneNumber,
        address,
        skills,
        experience,
        portfolioLink,
        resumeLink,
        shortBio,
        preferredCategory,
        availability,
        expectedRate,
        portfolio,
        walletBalance,
        profileImage
      } = req.body;

      if (name) user.name = name;
      if (dateOfBirth) user.dateOfBirth = dateOfBirth;
      if (phoneNumber) user.phoneNumber = phoneNumber;
      if (address) user.address = address;
      if (profileImage) user.profileImage = profileImage;
      if (portfolio) user.portfolio = portfolio;
      if (walletBalance !== undefined) user.walletBalance = walletBalance;

      user.freelancerProfile = {
        skills: skills || user.freelancerProfile.skills,
        experience: experience || user.freelancerProfile.experience,
        portfolioLink: portfolioLink || user.freelancerProfile.portfolioLink,
        resumeLink: resumeLink || user.freelancerProfile.resumeLink,
        shortBio: shortBio || user.freelancerProfile.shortBio,
        preferredCategory: preferredCategory || user.freelancerProfile.preferredCategory,
        availability: availability || user.freelancerProfile.availability,
        expectedRate: expectedRate || user.freelancerProfile.expectedRate,
      };

      const updatedUser = await user.save();
      return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: updatedUser,
      });
    } else if (role === "client") {
      const user = await Client.findById(req.user._id);
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }

      const { name, dateOfBirth, phoneNumber, address, profileImage } = req.body;
      if (name) user.name = name;
      if (dateOfBirth) user.dateOfBirth = dateOfBirth;
      if (phoneNumber) user.phoneNumber = phoneNumber;
      if (address) user.address = address;
      if (profileImage) user.profileImage = profileImage;

      const updatedUser = await user.save();
      return res.status(200).json({
        success: true,
        message: "Profile updated successfully",
        data: updatedUser,
      });
    } else {
      return res.status(403).json({ success: false, message: "Invalid user role" });
    }
  } catch (error) {
    console.error("UpdateProfile Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Forgot Password (Send OTP)
// @route   POST /api/auth/forgotpassword
// @access  Public
// ─────────────────────────────────────────────
const forgotPassword = async (req, res) => {
  try {
    const { email, role } = req.body;
    let user;

    if (role === "client") {
      user = await Client.findOne({ email });
    } else {
      user = await Freelancer.findOne({ email });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found with that email and role" });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash OTP and set to field
    user.resetPasswordOtp = crypto.createHash("sha256").update(otp).digest("hex");

    // Set expire (10 minutes)
    user.resetPasswordOtpExpire = Date.now() + 10 * 60 * 1000;

    await user.save({ validateBeforeSave: false });

    const message = `You requested a password reset for your Freelancer Platform account.\n\nYour 6-digit OTP is: ${otp}\n\nIt is valid for 10 minutes.`;

    try {
      if (!process.env.GMAIL_EMAIL) {
        // Log locally if not configured
        console.log(`[DEVELOPMENT MODE - No Mailer] OTP for ${email}: ${otp}`);
        return res.status(200).json({
          success: true,
          message: "No email setup detected. OTP logged in backend terminal for local test flow.",
        });
      }

      await sendEmail({
        email: user.email,
        subject: "Account Password Reset OTP",
        message,
      });

      res.status(200).json({
        success: true,
        message: "OTP sent to your registered email.",
      });
    } catch (err) {
      console.error("Email Error:", err);
      user.resetPasswordOtp = undefined;
      user.resetPasswordOtpExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(500).json({ success: false, message: "Email could not be sent. Check backend config." });
    }
  } catch (error) {
    console.error("ForgotPassword Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ─────────────────────────────────────────────
// @desc    Reset Password (Using OTP)
// @route   PUT /api/auth/resetpassword
// @access  Public
// ─────────────────────────────────────────────
const resetPassword = async (req, res) => {
  try {
    const { email, role, otp, password } = req.body;
    
    if (!email || !otp || !password) {
      return res.status(400).json({ success: false, message: "Please provide email, OTP, and new password" });
    }

    // Hash the OTP from frontend to match the database
    const resetPasswordOtp = crypto.createHash("sha256").update(otp).digest("hex");
    
    let user;
    const query = {
      email,
      resetPasswordOtp,
      resetPasswordOtpExpire: { $gt: Date.now() },
    };

    if (role === "client") {
      user = await Client.findOne(query);
    } else {
      user = await Freelancer.findOne(query);
    }

    if (!user) {
      return res.status(400).json({ success: false, message: "Invalid or expired OTP" });
    }

    // Assign new password (Mongoose pre-save middleware will hash it)
    user.password = password;
    user.resetPasswordOtp = undefined;
    user.resetPasswordOtpExpire = undefined;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successful, please log in again",
    });
  } catch (error) {
    console.error("ResetPassword Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getStats = async (req, res) => {
  try {
    const { role, _id } = req.user;
    let stats = {};

    if (role === "freelancer") {
      const freelancer = await Freelancer.findById(_id);
      stats = {
        walletBalance: freelancer.walletBalance || 0,
        averageRating: freelancer.averageRating || 0,
        completedJobs: 5, // Placeholder
        earningsData: [
          { month: "Jan", amount: 400 },
          { month: "Feb", amount: 300 },
          { month: "Mar", amount: 600 },
          { month: "Apr", amount: 800 },
          { month: "May", amount: 500 },
          { month: "Jun", amount: freelancer.walletBalance || 0 },
        ],
      };
    } else if (role === "client") {
      const client = await Client.findById(_id);
      stats = {
        walletBalance: client.walletBalance || 0,
        averageRating: client.averageRating || 0,
        totalSpent: 1200, // Placeholder
        spendingData: [
          { month: "Jan", amount: 200 },
          { month: "Feb", amount: 400 },
          { month: "Mar", amount: 100 },
          { month: "Apr", amount: 300 },
          { month: "May", amount: 200 },
          { month: "Jun", amount: 1200 },
        ],
      };
    }

    res.status(200).json({ success: true, data: stats });
  } catch (error) {
    console.error("GetStats Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  getStats
};
