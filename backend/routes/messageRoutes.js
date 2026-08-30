const express = require("express");
const router = express.Router();
const { getConversations, getMessages, sendMessage } = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

// All routes require authentication
router.use(protect);

router.get("/conversations", getConversations);
router.get("/:id", getMessages);
router.post("/", sendMessage);

module.exports = router;
