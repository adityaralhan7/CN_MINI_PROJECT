require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: process.env.FRONTEND_URL || '*',
      },
    });

    app.set('io', io);

    io.on('connection', (socket) => {
      socket.on('join_session', (sessionId) => {
        if (sessionId) socket.join(`session:${sessionId}`);
      });

      socket.on('join_admin', () => {
        socket.join('admins');
      });
    });

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
