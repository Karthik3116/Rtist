const Review = require('../models/Review');
const User = require('../models/User');
const Order = require('../models/Order');

exports.createReview = async (req, res) => {
  try {
    const { orderId, rating, comment } = req.body;
    const customerId = req.user.id;

    // 1. Verify Order
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    
    // 2. Security Checks
    if (order.customer.toString() !== customerId) {
      return res.status(403).json({ error: 'Only the customer can review this order' });
    }
    if (order.status !== 'completed') {
      return res.status(400).json({ error: 'Order must be completed before reviewing' });
    }
    if (order.review) {
      return res.status(400).json({ error: 'Order already reviewed' });
    }

    // 3. Create Review
    const review = await Review.create({
      order: orderId,
      artist: order.artist,
      customer: customerId,
      rating,
      comment
    });

    // 4. Link Review to Order
    order.review = review._id;
    await order.save();

    // 5. Calculate New Average for Artist (Aggregation Pipeline)
    const stats = await Review.aggregate([
      { $match: { artist: order.artist } },
      { 
        $group: { 
          _id: '$artist', 
          avgRating: { $avg: '$rating' }, 
          nRating: { $sum: 1 } 
        } 
      }
    ]);

    // 6. Update User Profile Stats
    if (stats.length > 0) {
      await User.findByIdAndUpdate(order.artist, {
        avgRating: Math.round(stats[0].avgRating * 10) / 10, // Round to 1 decimal
        totalReviews: stats[0].nRating
      });
    }

    res.status(201).json(review);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
};

exports.getArtistReviews = async (req, res) => {
  try {
    const { artistId } = req.params;
    const reviews = await Review.find({ artist: artistId })
      .populate('customer', 'username avatarUrl')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};