const Notification = require("../models/Notification");

// @desc    Get all notifications for logged in user
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(20);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (notification) {
      if (notification.recipient.toString() !== req.user._id.toString()) {
        return res.status(401).json({ message: "Not authorized" });
      }
      notification.isRead = true;
      await notification.save();
      res.json(notification);
    } else {
      res.status(404).json({ message: "Notification not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const { getIO, getUserSocketId } = require("../utils/socket");

// @desc    Create a new notification
const createNotification = async (data) => {
  try {
    const notification = await Notification.create(data);
    
    // Real-time emit via Socket.io
    const io = getIO();
    const socketId = getUserSocketId(data.recipient.toString());
    if (socketId) {
      io.to(socketId).emit("new_notification", notification);
    }
    
    return notification;
  } catch (error) {
    console.error("Notification creation failed:", error.message);
  }
};

module.exports = { getNotifications, markAsRead, createNotification };
