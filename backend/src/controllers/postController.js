const Post = require('../models/Post');

exports.createPost = async (req, res) => {
  try {
    // req.user is set by auth middleware
    const mediaUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const post = await Post.create({
      artist: req.user._id,
      caption: req.body.caption || '',
      mediaUrl
    });
    res.json(post);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.getArtistPosts = async (req, res) => {
  const { artistId } = req.params;
  const posts = await Post.find({ artist: artistId }).sort({ createdAt: -1 });
  res.json(posts);
};

exports.getFeed = async (req, res) => {
  // returns top artists posts or top profiles as per SRS
  const posts = await Post.find().populate('artist').sort({ createdAt: -1 }).limit(50);
  res.json(posts);
};
