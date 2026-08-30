const { Server } = require("socket.io");

let io;
const users = new Map(); // Map to store userId -> socketId

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // Adjust this for production
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("New client connected:", socket.id);

    socket.on("join", (userId) => {
      users.set(userId, socket.id);
      console.log(`User ${userId} joined with socket ${socket.id}`);
    });

    socket.on("disconnect", () => {
      for (const [userId, socketId] of users.entries()) {
        if (socketId === socket.id) {
          users.delete(userId);
          break;
        }
      }
      console.log("Client disconnected:", socket.id);
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
};

const getUserSocketId = (userId) => users.get(userId);

module.exports = { initSocket, getIO, getUserSocketId };
