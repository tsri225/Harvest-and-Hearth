// authRoutes.js

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { User, jwtSecret } = require('./models');

// Route: POST /api/register
router.post('/register', async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!['farmer', 'restaurant', 'customer'].includes(role)) {
        return res.status(400).json({ message: 'Invalid role specified.' });
    }

    try {
        // Check if user already exists
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'User already exists.' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        user = new User({
            name,
            email,
            password: hashedPassword,
            role,
        });

        await user.save();

        // Respond with success (no need to send token on registration)
        res.status(201).json({ message: 'Registration successful. Please log in.', userId: user._id });

    } catch (error) {
        console.error("Registration Error:", error);
        res.status(500).json({ message: 'Server error during registration.' });
    }
});


// Route: POST /api/login
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        // Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid Credentials.' });
        }

        // Compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid Credentials.' });
        }

        // Generate JWT
        const payload = {
            id: user._id,
            role: user.role,
            name: user.name,
        };

        const token = jwt.sign(payload, jwtSecret, { expiresIn: '1h' });

        res.json({ token, user: { id: user._id, name: user.name, role: user.role, email: user.email } });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ message: 'Server error during login.' });
    }
});

module.exports = router;