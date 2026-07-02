// restaurantRoutes.js

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
// CRITICAL: Ensure correct imports from models and utils
const { MenuItem, Order } = require('./models'); 
const { authMiddleware, populateOrderQuery, processOrders } = require('./utils'); 


// --- MULTER CONFIGURATION (Same as farmerRoutes) ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `menu-${req.user.id}-${Date.now()}${ext}`); // Using user ID in filename
    },
});
const upload = multer({ storage });


router.get('/farmers', authMiddleware, async (req, res) => {
    try {
        const farmers = await User.find({ role: 'farmer' }).select('name imageUrl'); 
        res.json(farmers);
    } catch (error) {
        res.status(500).json({ message: 'Failed to load farmers.' });
    }
});

// ---------------- MENU ITEM LISTING (CRUD) ----------------

// 1. ADD Menu Item (Restaurant Role)
router.post('/menu', authMiddleware, upload.single('image'), async (req, res) => {
    if (req.user.role !== 'restaurant') return res.status(403).json({ message: 'Only restaurants allowed to add menu items.' });
    
    const { name, price, description } = req.body;
    if (!name || !price) return res.status(400).json({ message: 'Missing fields: Name and Price are required.' });

    let imageUrl = req.file ? `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}` : null;
    
    try {
        const menuItem = new MenuItem({ 
            restaurantId: req.user.id, 
            name, 
            price: Number(price), 
            description, 
            imageUrl 
        });
        await menuItem.save();
        res.json(menuItem);
    } catch (error) {
        console.error("Restaurant POST /menu error:", error);
        res.status(500).json({ message: 'Failed to add menu item.', error: error.message });
    }
});


// 2. GET Restaurant's Menu Items (CRITICAL FIX FOR THE CURRENT ERROR)
// Route: GET /api/restaurant/menu
router.get('/menu', authMiddleware, async (req, res) => {
    if (req.user.role !== 'restaurant') return res.status(403).json({ message: 'Access denied.' });
    try {
        // Fetch only items where 'restaurantId' matches the logged-in user's ID
        const menuItems = await MenuItem.find({ restaurantId: req.user.id });
        res.json(menuItems);
    } catch (error) {
        // Log this specific error for debugging
        console.error("RESTAURANT MENU FETCH FAIL:", error);
        res.status(500).json({ message: 'Failed to load menu items.', error: error.message });
    }
});

// 3. Update Menu Item Price/Description
router.put('/menu/:id', authMiddleware, async (req, res) => {
    if (req.user.role !== 'restaurant') return res.status(403).json({ message: 'Only restaurants can update menu items.' });
    
    const { id } = req.params;
    const { price, description } = req.body; 

    if (price === undefined && description === undefined) return res.status(400).json({ message: 'Must provide price or description to update.' });

    try {
        const item = await MenuItem.findById(id);
        if (!item) return res.status(404).json({ message: 'Menu item not found.' });
        // Authorization check
        if (item.restaurantId.toString() !== req.user.id) return res.status(403).json({ message: 'You are not authorized to update this item.' });

        if (price !== undefined) item.price = Number(price);
        if (description !== undefined) item.description = description;
        
        await item.save();
        res.json(item);

    } catch (error) {
        console.error("Restaurant PUT /menu/:id error:", error);
        res.status(500).json({ message: 'Failed to update menu item.', error: error.message });
    }
});


// ---------------- RESTAURANT DASHBOARD ORDERS ENDPOINTS (From previous turn) ----------------

// 4. Get the restaurant's purchase orders (Restaurant is the Buyer)
// ---------------- RESTAURANT DASHBOARD ORDERS ENDPOINTS ----------------

// 4. Get the restaurant's purchase orders (Restaurant is the Buyer)
router.get('/dashboard/purchases', authMiddleware, async (req, res) => {
    if (req.user.role !== 'restaurant') return res.status(403).json({ message: 'Access denied.' });
    try {
        // ✅ FIXED: Query using 'customerId' which holds the ID of the buyer (Restaurant)
        const orders = await populateOrderQuery(Order.find({ customerId: req.user.id }));
        const processedOrders = processOrders(orders);
        res.json(processedOrders);
    } catch (error) {
        console.error("RESTAURANT DASHBOARD PURCHASES FAIL:", error);
        res.status(500).json({ message: 'Failed to load purchase orders.', error: error.message });
    }
});

// 5. Get the restaurant's sales orders (Restaurant is the Seller)
router.get('/dashboard/sales', authMiddleware, async (req, res) => {
    if (req.user.role !== 'restaurant') return res.status(403).json({ message: 'Access denied.' });
    try {
        const orders = await populateOrderQuery(Order.find({ sellerRestaurantId: req.user.id }));
        const processedOrders = processOrders(orders);
        res.json(processedOrders);
    } catch (error) {
        console.error("RESTAURANT DASHBOARD SALES FAIL:", error);
        res.status(500).json({ message: 'Failed to load sales orders.', error: error.message });
    }
});

module.exports = router;