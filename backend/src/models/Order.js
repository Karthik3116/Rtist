const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, default: 'Untitled order' },
  description: { type: String },
  price: { type: Number, default: 0 },
  issuedDate: { type: Date, default: Date.now },
  deadline: { type: Date, default: null },
  status: {
    type: String,
    enum: ['pending', 'in_progress', 'completed', 'cancelled'],
    default: 'pending'
  },
  attachments: [{ type: String }],
  messages: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Message' }],
  
  // --- NEW FIELD ---
  // To quickly check if this order has already been reviewed
  review: { type: mongoose.Schema.Types.ObjectId, ref: 'Review' } 
}, { 
  timestamps: true 
});

module.exports = mongoose.model('Order', orderSchema);