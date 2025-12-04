const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { sendVerificationEmail } = require('../utils/email');

exports.register = async (req, res) => {
  const { fullName, username, email, password, role, coords } = req.body;
  
  try {
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) return res.status(400).json({ error: 'Username or Email already exists' });

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Basic location mapping (You can expand this with reverse geocoding API)
    const locationData = {
      coords: coords || { lat: 0, lng: 0 },
      area: 'Unknown Area', 
      country: 'Unknown Country',
      address: ''
    };

    const user = await User.create({
      fullName,
      username,
      email,
      passwordHash,
      role,
      location: locationData,
      verificationToken
    });

    // Send Email
    try {
      await sendVerificationEmail(email, verificationToken);
    } catch (emailErr) {
      console.error("Email failed:", emailErr);
      // Don't fail registration if email fails in dev, just log token
      console.log(`DEV ONLY: Verify link: ${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`);
    }

    res.status(201).json({ message: 'Registration successful. Please check your email to verify.' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Server error during registration' });
  }
};

exports.verifyEmail = async (req, res) => {
  const { token } = req.body;
  try {
    const user = await User.findOne({ verificationToken: token });
    if (!user) return res.status(400).json({ error: 'Invalid or expired token' });

    user.isVerified = true;
    user.verificationToken = undefined; // Clear token
    await user.save();

    res.json({ message: 'Email verified successfully! You can now login.' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.login = async (req, res) => {
  const { identifier, password } = req.body;
  try {
    const user = await User.findOne({ 
      $or: [{ email: identifier }, { username: identifier }] 
    });

    if (!user) return res.status(400).json({ error: 'Invalid credentials' });
    if (!user.isVerified) return res.status(403).json({ error: 'Please verify your email first.' });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ error: 'Invalid credentials' });

    const token = jwt.sign(
      { id: user._id, role: user.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '7d' }
    );

    res.json({ 
      token, 
      user: { 
        id: user._id, 
        username: user.username, 
        fullName: user.fullName, 
        role: user.role, 
        avatarUrl: user.avatarUrl 
      } 
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};