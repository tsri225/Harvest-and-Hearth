// models.js

const mongoose = require('mongoose');

// --- 1. User Schema ---
const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: String, // 'farmer', 'restaurant', 'customer'
    imageUrl: String,
});

// --- 2. Produce Schema ---
const produceSchema = new mongoose.Schema({
    farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, 
    name: String,
    quantity: Number,
    price: Number,
    description: String,
    imageUrl: String,
    createdAt: { type: Date, default: Date.now },
});

// --- 3. MenuItem Schema ---
const menuItemSchema = new mongoose.Schema({
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    description: String,
    price: { type: Number, required: true },
    imageUrl: String,
});

// --- 4. Order Schema (COMPLETE) ---
const orderSchema = new mongoose.Schema({
    // BUYER FIELD
    customerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true,
    },
    
    // SELLER FIELDS (Only one should be populated)
    farmerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        default: null, 
    }, 
    sellerRestaurantId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        default: null, 
    },
    
    // ITEM DATA
    itemName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    totalPrice: { type: Number, required: true, min: 0 }, 
    imageUrl: { type: String, required: false },
    type: {
        type: String, // 'grocery' or 'food'
        required: true,
        enum: ['grocery', 'food'],
    },

    // ITEM REFERENCE LINKS
    produceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Produce', default: null },
    menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', default: null },
    
    // STATUS
    status: { 
        type: String, 
        default: 'pending',
        enum: ['pending', 'accepted', 'rejected', 'delivered'],
    },
}, { 
    timestamps: true 
});


module.exports = {
    User: mongoose.model('User', userSchema),
    Produce: mongoose.model('Produce', produceSchema),
    MenuItem: mongoose.model('MenuItem', menuItemSchema),
    Order: mongoose.model('Order', orderSchema),
    jwtSecret: 'your_jwt_secret',
};