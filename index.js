const express = require("express");
const app = express();
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");
app.use(cors());

const server = http.createServer(app);

const port = 3005;

const io = new Server(server, {
  cors: {
    origin: "https://msdileepwhatapp.netlify.app/",
    methods: ["GET", "POST"],
    credentials: true
  },
});

// Track active users
const activeUsers = new Map();
const messageHistory = new Map();

io.on("connection", (socket) => {
  console.log(`\x1b[36mUser Connected:\x1b[0m ${socket.id}`);

  socket.on("join_room", ({ room, username }) => {
    socket.join(room);
    activeUsers.set(socket.id, { room, username });
    console.log(`\x1b[32m${username} (${socket.id}) joined room:\x1b[0m ${room}`);

    if (messageHistory.has(room)) {
      socket.emit('message_history', messageHistory.get(room));
      console.log(`\x1b[33mSent message history to ${username} for room ${room}\x1b[0m`);
    }
  });

  socket.on("send_message", (data) => {
    const timestamp = new Date().toISOString();
    const messageData = {
      message: data.message,
      username: data.username,
      senderId: data.senderId,
      room: data.room,
      timestamp
    };

    // Store message in history
    if (!messageHistory.has(data.room)) {
      messageHistory.set(data.room, []);
    }
    messageHistory.get(data.room).push(messageData);
    
    console.log(`\x1b[34mMessage from ${data.username} in room ${data.room}:\x1b[0m ${data.message}`);
    console.log(`\x1b[35mMessage timestamp:\x1b[0m ${timestamp}`);

    socket.to(data.room).emit("receive_message", {
      message: data.message,
      username: data.username,
      senderId: data.senderId,
      timestamp
    });
    
    console.log(`\x1b[32mMessage broadcast to room ${data.room}\x1b[0m`);
  });

  socket.on("typing", ({ room, username, isTyping }) => {
    socket.to(room).emit("typing", { username, isTyping });
    console.log(`\x1b[33m${username} is ${isTyping ? 'typing' : 'not typing'} in room ${room}\x1b[0m`);
  });

  socket.on("request_message_history", (room) => {
    if (messageHistory.has(room)) {
      socket.emit('message_history', messageHistory.get(room));
      console.log(`\x1b[36mSent message history for room ${room} to ${socket.id}\x1b[0m`);
    }
  });

  socket.on("disconnect", () => {
    const userData = activeUsers.get(socket.id);
    if (userData) {
      const { room, username } = userData;
      socket.leave(room);
      activeUsers.delete(socket.id);
      console.log(`\x1b[31m${username} (${socket.id}) left room ${room}\x1b[0m`);
    }
    console.log("\x1b[31mUser Disconnected:\x1b[0m", socket.id);
  });
});

server.listen(port, () => {
  console.log(`SERVER RUNNING on port http://localhost:${port}`);
});