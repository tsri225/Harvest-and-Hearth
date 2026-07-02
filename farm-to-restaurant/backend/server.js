// server.js (Main Node.js/Express Entry Point)

require('dotenv').config(); // Loads environment variables from .env

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

// --- CRITICAL IMPORTS: Ensure models and utils are imported here ---
// Assuming models.js contains all exported Mongoose Models, including Order
const { Order } = require('./models');
const { authMiddleware } = require('./utils'); // For protected routes

// Import modular route handlers
const authRoutes = require('./authRoutes');
const farmerRoutes = require('./farmerRoutes');
const restaurantRoutes = require('./restaurantRoutes');
const customerRoutes = require('./customerRoutes');

const app = express();
app.use(express.json());
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---------------- MONGODB CONNECTION ----------------
// Replace with your .env config or use directly here for demo/testing only
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://tsdpranavi_db_user:Pranavi%4005@clusterfarmrestaurant.20fwo8i.mongodb.net/farmrestaurant';

mongoose.connect(MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log("MongoDB connected"))
.catch(err => console.error("MongoDB Connection Error:", err));

// ---------------- ROUTE MOUNTING (MODULAR ROUTES) ----------------

// Auth Routes (Login/Register)
app.use('/api', authRoutes);

// Farmer Routes (CRUD, Dashboard)
app.use('/api/farmer', farmerRoutes);

// Restaurant Routes (CRUD, Dashboard)
app.use('/api/restaurant', restaurantRoutes);

// Customer Routes (Order, Browsing)
app.use('/api', customerRoutes);

// ---------------- GLOBAL ORDER STATUS UPDATE ROUTE ----------------
// Route: PUT /api/orders/:id/status (used by Farmer and Restaurant)
app.put('/api/orders/:id/status', authMiddleware, async (req, res) => {
    const { status } = req.body;

    if (!['accepted', 'delivered', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        // Seller Authorization Check
        const userIdString = req.user.id.toString();
        const userIsFarmerSeller = order.farmerId && order.farmerId.toString() === userIdString && req.user.role === 'farmer';
        const userIsRestaurantSeller = order.sellerRestaurantId && order.sellerRestaurantId.toString() === userIdString && req.user.role === 'restaurant';

        if (!userIsFarmerSeller && !userIsRestaurantSeller) {
            return res.status(403).json({ message: 'You are not authorized to update this order status.' });
        }

        // Status Update and Save
        order.status = status;
        await order.save({ validateModifiedOnly: true });

        res.json(order);

    } catch (error) {
        console.error("FAILED TO UPDATE ORDER STATUS (SERVER):", error);
        res.status(500).json({ message: 'Failed to update order status due to server error.' });
    }
});

// ---------------- SERVER LISTEN ----------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// --- End of server.js ---
