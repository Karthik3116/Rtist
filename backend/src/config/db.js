const mongoose = require('mongoose');

module.exports = async function () {
  const uri = process.env.MONGO_URI;
  console.log('Connecting to MongoDB at', uri);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
};
