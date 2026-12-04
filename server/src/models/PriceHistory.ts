import mongoose, { Schema, Document } from 'mongoose';
import type { CandlePoint, ChartRange, DataMode, Exchange } from '../types/market.js';

export interface IPriceHistory extends Document {
  symbol: string;
  exchange: Exchange;
  range: ChartRange;
  dataMode: DataMode;
  source: string;
  candles: CandlePoint[];
  fetchedAt: Date;
}

const CandleSchema = new Schema<CandlePoint>(
  {
    time: { type: Number, required: true },
    open: { type: Number, required: true },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    close: { type: Number, required: true },
    volume: { type: Number, required: true },
  },
  { _id: false }
);

const PriceHistorySchema = new Schema<IPriceHistory>(
  {
    symbol: { type: String, required: true, uppercase: true, index: true },
    exchange: { type: String, enum: ['NSE', 'BSE'], required: true },
    range: { type: String, enum: ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y'], required: true },
    dataMode: { type: String, enum: ['LIVE', 'DELAYED', 'DEMO'], required: true },
    source: { type: String, required: true },
    candles: { type: [CandleSchema], default: [] },
    fetchedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

PriceHistorySchema.index({ symbol: 1, range: 1 }, { unique: true });

export const PriceHistoryModel =
  mongoose.models.PriceHistory ||
  mongoose.model<IPriceHistory>('PriceHistory', PriceHistorySchema);
