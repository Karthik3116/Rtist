const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  mobile: { type: String },
  role: { type: String, enum: ['customer', 'artist'], default: 'customer' },
  
  location: {
    coords: { lat: Number, lng: Number },
    address: String,
    country: String,
    area: String
  },

  // Artist specific
  bio: String,
  pricePerArt: { type: Number, default: 0 },
  avgCompletionDays: { type: Number, default: 3 },
  avatarUrl: { type: String, default: '' },
  
  // --- NEW RATING STATS ---
  avgRating: { type: Number, default: 0 }, // Cached average
  totalReviews: { type: Number, default: 0 }, // Cached count
  // -----------------------

  isVerified: { type: Boolean, default: false },
  verificationToken: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('User', userSchema);