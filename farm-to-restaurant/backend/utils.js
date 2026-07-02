// utils.js

const jwt = require('jsonwebtoken');
const { jwtSecret } = require('./models');

// --- 1. AUTH MIDDLEWARE ---
const authMiddleware = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
        return res.status(401).json({ message: 'Authentication token required.' });
    }
    try {
        const decoded = jwt.verify(token, jwtSecret);
        req.user = decoded; // { id, role, name }
        next();
    } catch (error) {
        return res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

// --- 2. POPULATE QUERY HELPER ---
const populateOrderQuery = (query) => {
    return query.populate('farmerId', 'name')
                .populate('sellerRestaurantId', 'name')
                .populate('customerId', 'name'); 
};

// --- 3. PROCESS ORDERS HELPER ---
const processOrders = (orders) => {
    return orders.map(order => {
        let sellerName = 'N/A';
        let buyerName = order.customerId ? order.customerId.name : 'N/A';
        let type = 'unknown';

        if (order.farmerId) {
            sellerName = order.farmerId.name;
            type = 'grocery';
        } else if (order.sellerRestaurantId) {
            sellerName = order.sellerRestaurantId.name;
            type = 'food';
        }
        
        // This is the clean structure returned to the frontend
        return {
            _id: order._id,
            itemName: order.itemName,
            quantity: order.quantity,
            totalPrice: order.totalPrice,
            status: order.status,
            type: type,
            sellerName: sellerName,
            buyerName: buyerName, // Useful for the seller dashboards
            createdAt: order.createdAt,
            imageUrl: order.imageUrl || null
        };
    });
};

module.exports = { 
    authMiddleware, 
    populateOrderQuery, 
    processOrders 
};