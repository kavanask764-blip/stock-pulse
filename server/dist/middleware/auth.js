import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
export function signToken(payload) {
    return jwt.sign(payload, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn,
    });
}
export function verifyToken(token) {
    try {
        return jwt.verify(token, env.jwtSecret);
    }
    catch {
        return null;
    }
}
export function requireAuth(req, res, next) {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
    }
    const decoded = verifyToken(token);
    if (!decoded) {
        res.status(401).json({ error: 'Invalid or expired session token.' });
        return;
    }
    req.user = decoded;
    next();
}
