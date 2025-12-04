const { Server } = require('socket.io');
let io = null;

function initSockets(server) {
  if (io) return io;
  io = new Server(server, {
    cors: { origin: process.env.FRONTEND_URL || '*' }
  });

  io.on('connection', (socket) => {
    // Join a room for a specific Order (Session)
    socket.on('join_order', (orderId) => {
      socket.join(String(orderId));
      console.log(`Socket ${socket.id} joined order room ${orderId}`);
    });

    // Handle Order Message
    socket.on('send_order_message', (payload) => {
      // payload: { orderId, from, text, ... }
      // Broadcast to everyone in this order room
      io.to(String(payload.orderId)).emit('receive_order_message', payload);
    });

    // Handle Status Updates
    socket.on('update_status', (payload) => {
      io.to(String(payload.orderId)).emit('status_change', payload);
    });

    socket.on('disconnect', () => {});
  });

  return io;
}

function getIO() { return io; }

module.exports = { initSockets, getIO };