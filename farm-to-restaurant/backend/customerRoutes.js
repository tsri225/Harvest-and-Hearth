// customerRoutes.js

const express = require('express');
const router = express.Router();
// CRITICAL: Ensure correct imports
const { User, Produce, MenuItem, Order } = require('./models'); 
const { authMiddleware, populateOrderQuery, processOrders } = require('./utils'); 


// ---------------- 1. BROWSE SELLERS/ITEMS ----------------

// Route: GET /api/farmers (List all farmers)
router.get('/farmers', authMiddleware, async (req, res) => {
    try {
        // NOTE: User is imported but not used here. Assuming User is available globally or imported correctly elsewhere.
        const farmers = await User.find({ role: 'farmer' }).select('name imageUrl'); 
        res.json(farmers);
    } catch (error) {
        res.status(500).json({ message: 'Failed to load farmers.' });
    }
});

// Route: GET /api/restaurants (List all restaurants)
router.get('/restaurants', authMiddleware, async (req, res) => {
    try {
        const restaurants = await User.find({ role: 'restaurant' }).select('name imageUrl');
        res.json(restaurants);
    } catch (error) {
        res.status(500).json({ message: 'Failed to load restaurants.' });
    }
});

// Route: GET /api/produce (List ALL available produce)
router.get('/produce', authMiddleware, async (req, res) => {
    try {
        const produceList = await Produce.find({ quantity: { $gt: 0 } }).populate('farmerId', 'name');
        res.json(produceList);
    } catch (error) {
        res.status(500).json({ message: 'Failed to load available produce.' });
    }
});

// Route: GET /api/menu/:restaurantId (Get menu for a specific restaurant)
router.get('/menu/:restaurantId', authMiddleware, async (req, res) => {
    try {
        const menuItems = await MenuItem.find({ restaurantId: req.params.restaurantId });
        res.json(menuItems);
    } catch (error) {
        res.status(500).json({ message: 'Failed to load menu items.' });
    }
});


// ---------------- 2. ORDER PLACEMENT (FIXED) ----------------

// Route: POST /api/orders
router.post('/orders', authMiddleware, async (req, res) => {
    
    const { produceId, menuItemId, quantity } = req.body;
    const qtyNum = Number(quantity);
    const userRole = req.user.role; // Get the role once

    if (!qtyNum || qtyNum <= 0) {
        return res.status(400).json({ message: 'Invalid quantity.' });
    }

    let item, itemType, sellerIdField, sellerId, itemPrice;
    
    try {
        if (produceId) {
            // Case 1: Ordering Produce (Grocery)
            
            // ✅ FIX: Allow both 'customer' AND 'restaurant' to buy produce
            if (userRole !== 'customer' && userRole !== 'restaurant') {
                return res.status(403).json({ message: 'Only customers or restaurants can order produce.' });
            }
            // ----------------------------------------------------

            item = await Produce.findById(produceId);
            if (!item) return res.status(404).json({ message: 'Produce item not found.' });
            if (qtyNum > item.quantity) return res.status(400).json({ message: `Only ${item.quantity} units of ${item.name} available.` });
            
            itemType = 'grocery';
            sellerIdField = 'farmerId'; // Field to populate in Order model
            sellerId = item.farmerId;
            itemPrice = item.price;

        } else if (menuItemId) {
            // Case 2: Ordering Menu Item (Food)
            
            // Role check for Menu Items: Only 'customer' is the intended food buyer
            if (userRole !== 'customer') { 
                // If you want to let restaurants order food too, change this to: 
                // if (userRole !== 'customer' && userRole !== 'restaurant') { ... }
                return res.status(403).json({ message: 'Only customers can order menu items (food).' });
            }
            // ----------------------------------------------------

            item = await MenuItem.findById(menuItemId);
            if (!item) return res.status(404).json({ message: 'Menu item not found.' });

            itemType = 'food';
            sellerIdField = 'sellerRestaurantId'; 
            sellerId = item.restaurantId;        
            itemPrice = item.price;
            
        } else {
            return res.status(400).json({ message: 'Must specify produceId or menuItemId.' });
        }

        // --- Calculate and Create Order ---
        const totalPrice = qtyNum * itemPrice;

        const newOrder = new Order({
            customerId: req.user.id,
            itemName: item.name,
            quantity: qtyNum,
            totalPrice: totalPrice, 
            status: 'pending',
            type: itemType,
            imageUrl: item.imageUrl,
            
            [sellerIdField]: sellerId, 
            
            produceId: produceId || undefined,
            menuItemId: menuItemId || undefined,
        });

        await newOrder.save();

        // Update inventory for produce orders
        if (itemType === 'grocery') {
            item.quantity -= qtyNum;
            await item.save({ validateModifiedOnly: true }); 
        }

        res.status(201).json(newOrder);

    } catch (error) {
        console.error("ORDER PLACEMENT FAILED:", error);
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Order validation failed. Check required fields.', details: error.message });
        }
        res.status(500).json({ message: 'Failed to place order due to server error.' });
    }
});


// ---------------- 3. ORDER HISTORY ----------------

// Route: GET /api/customer/orders
router.get('/customer/orders', authMiddleware, async (req, res) => {
    // NOTE: This route should probably be changed to use the user's role:
    // If the logged-in user is a restaurant, this fetches their purchase history.
    // If the logged-in user is a customer, this fetches their purchase history.
    
    // For now, we will stick to the current implementation but note that restaurants can also be buyers.
    // Since the buyer ID is always saved as 'customerId' in the Order model, the current query works for all buyers.
    
    try {
        // Query by the correct customerId field, then populate, then sort
        const orders = await populateOrderQuery(
            Order.find({ customerId: req.user.id }) // 'customerId' holds the ID of the buyer (Customer or Restaurant)
            .sort({ createdAt: -1 })
        );
        const processedOrders = processOrders(orders);
        res.json(processedOrders);
    } catch (error) {
        console.error("CUSTOMER ORDER HISTORY FAIL:", error);
        res.status(500).json({ message: 'Failed to load customer orders.' });
    }
});


module.exports = router;