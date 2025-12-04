// backend/src/routes/posts.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { upload } = require('../middlewares/upload');
const postController = require('../controllers/postController');

router.post('/', auth, upload.single('media'), postController.createPost);
router.get('/artist/:artistId', postController.getArtistPosts);
router.get('/feed', postController.getFeed);

module.exports = router;
