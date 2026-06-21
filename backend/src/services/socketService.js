const socketIo = require('socket.io');

let io = null;

const initSocket = (server) => {
  io = socketIo(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // Join order room for tracking status & delivery updates
    socket.on('join_order', (orderId) => {
      socket.join(`order:${orderId}`);
      console.log(`Socket ${socket.id} joined room: order:${orderId}`);
    });

    // Join restaurant room for new order notifications
    socket.on('join_restaurant', (restaurantId) => {
      socket.join(`restaurant:${restaurantId}`);
      console.log(`Socket ${socket.id} joined room: restaurant:${restaurantId}`);
    });

    // Join admin room for system-wide notifications
    socket.on('join_admin', () => {
      socket.join('admin_dashboard');
      console.log(`Socket ${socket.id} joined room: admin_dashboard`);
    });

    // Handle delivery driver location updates
    socket.on('update_location', (data) => {
      const { orderId, driverId, latitude, longitude } = data;
      console.log(`Location update for Order ${orderId}: Lat ${latitude}, Lng ${longitude}`);
      
      // Broadcast location to the order room
      io.to(`order:${orderId}`).emit('location_updated', {
        driverId,
        latitude,
        longitude,
        timestamp: new Date(),
      });
    });

    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
    });
  });

  return io;
};

const getIo = () => {
  return io;
};

// Helper function to notify order update
const notifyOrderUpdate = (orderId, orderStatus, extraData = {}) => {
  if (io) {
    io.to(`order:${orderId}`).emit('order_status_updated', {
      orderId,
      status: orderStatus,
      ...extraData,
    });
    // Also notify admin dashboard
    io.to('admin_dashboard').emit('admin_order_update', {
      orderId,
      status: orderStatus,
      ...extraData,
    });
  }
};

// Helper function to notify new order to restaurant
const notifyNewOrder = (restaurantId, order) => {
  if (io) {
    io.to(`restaurant:${restaurantId}`).emit('new_order_received', order);
    io.to('admin_dashboard').emit('admin_new_order', order);
  }
};

module.exports = {
  initSocket,
  getIo,
  notifyOrderUpdate,
  notifyNewOrder,
};
