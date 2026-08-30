const express = require("express");
const router = express.Router();

const { registerUser, loginUser, getMe, updateProfile, forgotPassword, resetPassword, getStats } = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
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
router.get("/stats", protect, getStats);
router.post("/upload", protect, upload.single("image"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Please upload a file" });
  }
  res.status(200).json({
    success: true,
    data: `http://localhost:5000/uploads/${req.file.filename}`,
  });
});

module.exports = router;
