import mongoose, { Schema } from 'mongoose';
const WatchlistItemSchema = new Schema({
    symbol: { type: String, required: true, uppercase: true, trim: true },
    exchange: { type: String, enum: ['NSE', 'BSE'], required: true },
    companyName: { type: String, required: true, trim: true },
    addedAt: { type: Date, default: Date.now },
}, { _id: false });
const WatchlistSchema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    items: { type: [WatchlistItemSchema], default: [] },
}, { timestamps: true });
WatchlistSchema.index({ userId: 1, name: 1 }, { unique: true });
export const WatchlistModel = mongoose.models.Watchlist || mongoose.model('Watchlist', WatchlistSchema);
