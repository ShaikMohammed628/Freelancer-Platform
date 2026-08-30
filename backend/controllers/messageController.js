const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const { getIO, getUserSocketId } = require("../utils/socket");

// @desc    Get or Create Conversation
const getOrCreateConversation = async (userId, otherId, userRole, otherRole) => {
  let conversation = await Conversation.findOne({
    "participants.participantId": { $all: [userId, otherId] }
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [
        { participantId: userId, participantModel: userRole },
        { participantId: otherId, participantModel: otherRole }
      ]
    });
  }
  return conversation;
};

// @desc    Get all conversations
// @route   GET /api/messages/conversations
const getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      "participants.participantId": req.user._id
    })
    .populate("participants.participantId", "name")
    .populate("lastMessage")
    .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get messages
const getMessages = async (req, res) => {
  try {
    const messages = await Message.find({ conversationId: req.params.id })
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Send message
const sendMessage = async (req, res) => {
  const { conversationId, content, recipientId, recipientModel } = req.body;

  try {
    let convId = conversationId;
    
    if (!convId && recipientId) {
       const userRole = req.user.role === 'client' ? 'Client' : 'Freelancer';
       const conv = await getOrCreateConversation(req.user._id, recipientId, userRole, recipientModel);
       convId = conv._id;
    }

    const newMessage = await Message.create({
      conversationId: convId,
      sender: req.user._id,
      senderModel: req.user.role === 'client' ? 'Client' : 'Freelancer',
      content,
    });

    await Conversation.findByIdAndUpdate(convId, {
      lastMessage: newMessage._id,
      updatedAt: Date.now()
    });

    // Real-time emission
    const io = getIO();
    const targetSocketId = getUserSocketId(recipientId);
    if (targetSocketId) {
      io.to(targetSocketId).emit("new_message", newMessage);
    }

    res.status(201).json(newMessage);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getConversations, getMessages, sendMessage };
