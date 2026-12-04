import mongoose, { Schema } from 'mongoose';
const UserSchema = new Schema({
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    preferences: {
        theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
        defaultExchange: { type: String, enum: ['NSE', 'BSE'], default: 'NSE' },
    },
}, { timestamps: true });
export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
