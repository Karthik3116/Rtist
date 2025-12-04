const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const chatController = require('../controllers/chatController');

router.post('/send', auth, chatController.sendMessage);
// Fetch by Order ID now, not User ID
router.get('/order/:orderId', auth, chatController.getMessagesByOrder); 

module.exports = router;