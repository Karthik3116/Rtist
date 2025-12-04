const Message = require('../models/Message');
const { getIO } = require('../socket'); // Import getIO to use socket

exports.sendMessage = async (req, res) => {
  try {
    const { to, text, orderId } = req.body;
    
    // 1. Create Message in DB
    const msg = await Message.create({ 
      from: req.user._id, 
      to, 
      text, 
      order: orderId 
    });
    
    // 2. Populate details for frontend
    const fullMsg = await msg.populate('from', 'username avatarUrl');

    // 3. FIX: Emit Socket Event from SERVER immediately after saving
    // This ensures real-time delivery to everyone in the room
    const io = getIO();
    if (io) {
        io.to(String(orderId)).emit('receive_order_message', fullMsg);
    }

    res.json(fullMsg);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
};

exports.getMessagesByOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const messages = await Message.find({ order: orderId })
      .populate('from', 'username avatarUrl')
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};