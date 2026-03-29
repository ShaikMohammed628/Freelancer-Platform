const express = require("express");
const router = express.Router();

const { registerUser, loginUser, getMe, updateProfile, forgotPassword, resetPassword } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { registerValidation, loginValidation } = require("../validations/authValidation");

// Public routes
router.post("/register", registerValidation, registerUser);
router.post("/login", loginValidation, loginUser);
router.post("/forgotpassword", forgotPassword);
router.put("/resetpassword", resetPassword);

// Private routes
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

module.exports = router;
