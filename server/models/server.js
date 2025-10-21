require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const Message = require('./models/Message');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/chatapp';

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*" // for dev; restrict in production
  }
});

// Simple route
app.get('/', (req, res) => res.send('Chat server running'));

// Endpoint to fetch last N messages (optional)
app.get('/messages', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const messages = await Message.find().sort({ timestamp: 1 }).limit(limit);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // send last messages on connect
  Message.find().sort({ timestamp: 1 }).limit(100).then(messages => {
    socket.emit('chatHistory', messages);
  }).catch(err => console.error(err));

  // when client sends a message
  socket.on('sendMessage', async (data) => {
    try {
      const { username, message } = data;
      const msg = new Message({ username, message });
      await msg.save();
      io.emit('receiveMessage', msg); // broadcast to all clients
    } catch (err) {
      console.error('Error saving message:', err);
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
