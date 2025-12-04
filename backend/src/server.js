require('dotenv').config({ path: '../.env' });
const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const dbConnect = require('./config/db');
const { initSockets } = require('./socket');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const postRoutes = require('./routes/posts');
const orderRoutes = require('./routes/orders');
const chatRoutes = require('./routes/chat');
const reviewRoutes = require('./routes/reviews');

const app = express();
const server = http.createServer(app);

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

// --- FIX: Make the uploads path absolute and robust ---
const uploadsPath = path.resolve(__dirname, '../uploads');
// Log the path so you can verify it in your terminal
console.log('Serving static files from:', uploadsPath);
app.use('/uploads', express.static(uploadsPath));
// -----------------------------------------------------

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/reviews', reviewRoutes);

const PORT = process.env.PORT || 4000;

dbConnect().then(() => {
  initSockets(server);
  server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}).catch(err => console.error(err));