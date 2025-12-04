const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/auth');
const userController = require('../controllers/userController');
const { upload } = require('../middlewares/upload'); // Import the upload middleware

router.get('/search', userController.searchArtists); 
router.get('/:id', userController.getUser);
router.get('/', async (req, res) => {
  res.json({ ok: true, message: 'users route' });
});

// Authenticated routes
router.put('/me', authMiddleware, userController.updateProfile);

// --- NEW ROUTE: Upload Avatar ---
// Key: 'avatar' matches the formData key in frontend
router.post('/avatar', authMiddleware, upload.single('avatar'), userController.uploadAvatar);
// --------------------------------

module.exports = router;