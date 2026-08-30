const express = require("express");
const router = express.Router();
const { getWalletBalance, depositFunds, withdrawFunds } = require("../controllers/walletController");
const { protect } = require("../middleware/authMiddleware");

// All routes require authentication
router.use(protect);

router.get("/balance", getWalletBalance);
router.post("/deposit", depositFunds);
router.post("/withdraw", withdrawFunds);

module.exports = router;
