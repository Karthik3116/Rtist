const User = require('../models/User');
// We don't need reverseGeocode here for the avatar, but keeping existing imports
const { reverseGeocode } = require('../utils/geocode');

exports.getUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select('-passwordHash -verificationToken');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

// --- NEW FUNCTION: Upload Avatar ---
exports.uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    // Force forward slashes for URLs
    const avatarUrl = `/uploads/${req.file.filename}`;
    
    // Update and return the NEW user object
    const user = await User.findByIdAndUpdate(
      req.user._id, 
      { avatarUrl }, 
      { new: true } 
    ).select('-passwordHash -verificationToken');

    res.json(user);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Avatar upload failed' });
  }
};
// ----------------------------------

exports.updateProfile = async (req, res) => {
  try {
    const user = req.user; // Set by auth middleware
    
    if (!user.isVerified) {
      return res.status(403).json({ error: 'Please verify your email before updating your profile.' });
    }

    const allowed = ['fullName', 'username', 'mobile', 'bio', 'pricePerArt', 'avgCompletionDays', 'avatarUrl'];
    
    allowed.forEach(k => { 
      if (req.body[k] !== undefined) {
        user[k] = req.body[k]; 
      }
    });

    if (req.body.location) {
        user.location = { ...user.location, ...req.body.location };
    }

    await user.save();
    
    const safeUser = user.toObject();
    delete safeUser.passwordHash;
    delete safeUser.verificationToken;
    
    res.json(safeUser);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Update failed' });
  }
};

exports.searchArtists = async (req, res) => {
  try {
    const { sortBy } = req.query; 
    let q = User.find({ role: 'artist' }).select('-passwordHash -verificationToken');
    
    if (sortBy === 'price') {
        q = q.sort({ pricePerArt: 1 });
    }
    
    const artists = await q.limit(50);
    res.json(artists);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};