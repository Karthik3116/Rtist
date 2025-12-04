const mongoose = require('mongoose');

const postSchema = new mongoose.Schema({
  artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  caption: String,
  mediaUrl: String,
  createdAt: { type: Date, default: Date.now },
  likes: { type: Number, default: 0 }
});

module.exports = mongoose.model('Post', postSchema);
