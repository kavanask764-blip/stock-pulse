import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { storage } from '../services/storageService.js';
import { requireAuth, signToken, } from '../middleware/auth.js';
const router = Router();
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || name.trim().length < 2) {
            res.status(400).json({ error: 'Full name must be at least 2 characters.' });
            return;
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            res.status(400).json({ error: 'Please provide a valid email address.' });
            return;
        }
        if (!password || password.length < 6) {
            res.status(400).json({ error: 'Password must be at least 6 characters.' });
            return;
        }
        const existing = await storage.findUserByEmail(email);
        if (existing) {
            res.status(409).json({ error: 'An account with this email already exists.' });
            return;
        }
        const passwordHash = await bcrypt.hash(password, 10);
        const user = await storage.createUser({ name, email, passwordHash });
        // Initialize a default watchlist for the new user
        await storage.createWatchlist(user.id, 'My Watchlist');
        const token = signToken({ userId: user.id, email: user.email, name: user.name });
        res.status(201).json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                preferences: user.preferences,
                createdAt: user.createdAt,
            },
        });
    }
    catch (err) {
        console.error('[Auth Register Error]', err);
        res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
});
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ error: 'Email and password are required.' });
            return;
        }
        const user = await storage.findUserByEmail(email);
        if (!user) {
            res.status(401).json({ error: 'Invalid email or password.' });
            return;
        }
        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) {
            res.status(401).json({ error: 'Invalid email or password.' });
            return;
        }
        const token = signToken({ userId: user.id, email: user.email, name: user.name });
        res.json({
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                preferences: user.preferences,
                createdAt: user.createdAt,
            },
        });
    }
    catch (err) {
        console.error('[Auth Login Error]', err);
        res.status(500).json({ error: 'Login failed. Please try again.' });
    }
});
router.post('/logout', (_req, res) => {
    res.json({ message: 'Logged out successfully.' });
});
router.get('/me', requireAuth, async (req, res) => {
    try {
        const user = await storage.findUserById(req.user.userId);
        if (!user) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                preferences: user.preferences,
                createdAt: user.createdAt,
            },
        });
    }
    catch {
        res.status(500).json({ error: 'Failed to load profile.' });
    }
});
router.put('/profile', requireAuth, async (req, res) => {
    try {
        const { name, preferences } = req.body;
        const updated = await storage.updateUserProfile(req.user.userId, { name, preferences });
        if (!updated) {
            res.status(404).json({ error: 'User not found.' });
            return;
        }
        res.json({
            user: {
                id: updated.id,
                name: updated.name,
                email: updated.email,
                preferences: updated.preferences,
                createdAt: updated.createdAt,
            },
        });
    }
    catch {
        res.status(500).json({ error: 'Failed to update profile.' });
    }
});
export default router;
