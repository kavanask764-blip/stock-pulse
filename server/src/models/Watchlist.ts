import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IWatchlistItem {
  symbol: string;
  exchange: 'NSE' | 'BSE';
  companyName: string;
  addedAt: Date;
}

export interface IWatchlist extends Document {
  userId: Types.ObjectId | string;
  name: string;
  items: IWatchlistItem[];
  createdAt: Date;
  updatedAt: Date;
}

const WatchlistItemSchema = new Schema<IWatchlistItem>(
  {
    symbol: { type: String, required: true, uppercase: true, trim: true },
    exchange: { type: String, enum: ['NSE', 'BSE'], required: true },
    companyName: { type: String, required: true, trim: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const WatchlistSchema = new Schema<IWatchlist>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    items: { type: [WatchlistItemSchema], default: [] },
  },
  { timestamps: true }
);

WatchlistSchema.index({ userId: 1, name: 1 }, { unique: true });

export const WatchlistModel =
  mongoose.models.Watchlist || mongoose.model<IWatchlist>('Watchlist', WatchlistSchema);
