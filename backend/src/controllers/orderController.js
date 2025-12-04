const Order = require('../models/Order');
const User = require('../models/User');

// Create Order (Start Session)
exports.createOrder = async (req, res) => {
  try {
    const customer = req.user;
    const { artistId, title, description, price, deadline } = req.body;

    const artist = await User.findById(artistId);
    if (!artist) return res.status(404).json({ error: 'Artist not found' });

    const order = await Order.create({
      customer: customer._id,
      artist: artistId,
      title: title || 'New Project',
      description,
      price: price || artist.pricePerArt,
      deadline,
      status: 'pending' // Initial status
    });

    res.status(201).json(order);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// Get Single Order (Session Details)
exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'username fullName avatarUrl')
      .populate('artist', 'username fullName avatarUrl');
    
    if (!order) return res.status(404).json({ error: 'Order not found' });

    // Security check
    if (order.customer._id.toString() !== req.user.id && order.artist._id.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json(order);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// Update Status (The core flow logic)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user = req.user;

    const order = await Order.findById(id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    // Role-based status restrictions
    if (user.role === 'customer') {
      // Customer can only mark as Completed (ending session) or Cancelled
      if (status !== 'completed' && status !== 'cancelled') {
        return res.status(403).json({ error: 'Customers can only mark Complete or Cancel' });
      }
    } else if (user.role === 'artist') {
      // Artist moves it forward: Pending -> In Progress -> Delivered
      const allowed = ['accepted', 'in_progress', 'delivered'];
      if (!allowed.includes(status)) {
        return res.status(403).json({ error: 'Invalid status update for Artist' });
      }
    }

    order.status = status;
    await order.save();
    
    // Notify via socket (handled in frontend via emit, or here if preferred)
    res.json(order);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// Get My Orders
exports.getMyOrders = async (req, res) => {
  try {
    const filter = req.user.role === 'artist' ? { artist: req.user.id } : { customer: req.user.id };
    const orders = await Order.find(filter)
      .populate('artist', 'username fullName')
      .populate('customer', 'username fullName')
      .sort({ updatedAt: -1 });
    res.json(orders);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};