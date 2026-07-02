// farmerRoutes.js (The complete file with the correction)

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
// CRITICAL: Ensure correct relative path for models and utils
const { Produce, Order } = require('./models'); 
const { authMiddleware, populateOrderQuery, processOrders } = require('./utils'); 

// ... (MULTER CONFIGURATION remains the same) ...
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${file.fieldname}-${Date.now()}${ext}`);
    },
});
const upload = multer({ storage });


// ---------------- PRODUCE LISTING (CRUD) ----------------
// Add produce (Farmers)
router.post('/produce', authMiddleware, upload.single('image'), async (req, res) => {
    if (req.user.role !== 'farmer') return res.status(403).json({ message: 'Only farmers allowed' });
    const { name, quantity, price, description } = req.body;
    if (!name || !quantity || !price) return res.status(400).json({ message: 'Missing fields' });

    let imageUrl = req.file ? `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}` : null;
    try {
        const produce = new Produce({ farmerId: req.user.id, name, quantity, price, description, imageUrl });
        await produce.save();
        res.json(produce);
    } catch (error) {
        console.error("Farmer POST /produce error:", error);
        res.status(500).json({ message: 'Failed to add produce.' });
    }
});

// Update Produce Quantity/Price (Inventory Update)
router.put('/produce/:id', authMiddleware, async (req, res) => {
    if (req.user.role !== 'farmer') return res.status(403).json({ message: 'Only farmers can update produce.' });
    
    const { id } = req.params;
    const { quantity, price } = req.body; 

    if (quantity === undefined && price === undefined) return res.status(400).json({ message: 'Must provide quantity or price to update.' });

    try {
        const produce = await Produce.findById(id);
        if (!produce) return res.status(404).json({ message: 'Produce item not found.' });
        if (produce.farmerId.toString() !== req.user.id) return res.status(403).json({ message: 'You are not authorized to update this item.' });

        if (quantity !== undefined) produce.quantity = Number(quantity);
        if (price !== undefined) produce.price = Number(price);
        
        await produce.save();
        res.json(produce);

    } catch (error) {
        console.error("Farmer PUT /produce/:id error:", error);
        res.status(500).json({ message: 'Failed to update produce units/price.', error: error.message });
    }
});


// ---------------- FARMER DASHBOARD ENDPOINTS ----------------

// 1. Get only the farmer's listed products (Inventory)
router.get('/dashboard/products', authMiddleware, async (req, res) => {
    if (req.user.role !== 'farmer') return res.status(403).json({ message: 'Access denied.' });
    try {
        const products = await Produce.find({ farmerId: req.user.id });
        res.json(products);
    } catch (error) {
        // Log this error to see if the inventory fetch fails
        console.error("FARMER DASHBOARD PRODUCTS FAIL:", error);
        res.status(500).json({ message: 'Failed to load farm inventory', error: error.message });
    }
});

// 2. Get only the farmer's orders (as a Seller) - CORRECTED
// 2. Get only the farmer's orders (as a Seller) - CORRECTED
router.get('/dashboard/orders', authMiddleware, async (req, res) => {
    if (req.user.role !== 'farmer') return res.status(403).json({ message: 'Access denied.' });
    try {
        // ✅ FIX: Query using 'farmerId' (since the Order model uses farmerId for farmer sales)
        const orders = await populateOrderQuery(Order.find({ farmerId: req.user.id })); 
        const processedOrders = processOrders(orders);
        res.json(processedOrders);
    } catch (error) {
        // Log this error to see if the orders fetch fails
        console.error("FARMER DASHBOARD ORDERS FAIL:", error);
        res.status(500).json({ message: 'Failed to load customer orders', error: error.message });
    }
});

module.exports = router;