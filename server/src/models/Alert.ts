import mongoose, { Schema, Document, Types } from 'mongoose';
import type { AlertType, Exchange } from '../types/market.js';

export interface IAlert extends Document {
  userId: Types.ObjectId | string;
  symbol: string;
  exchange: Exchange;
  companyName: string;
  alertType: AlertType;
  targetValue: number;
  baselinePrice: number;
  isActive: boolean;
  triggered: boolean;
  triggeredAt?: Date;
  triggeredPrice?: number;
  acknowledged: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const AlertSchema = new Schema<IAlert>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    symbol: { type: String, required: true, uppercase: true, trim: true },
    exchange: { type: String, enum: ['NSE', 'BSE'], required: true },
    companyName: { type: String, required: true, trim: true },
    alertType: {
      type: String,
      enum: ['PRICE_ABOVE', 'PRICE_BELOW', 'PCT_UP', 'PCT_DOWN'],
      required: true,
    },
    targetValue: { type: Number, required: true },
    baselinePrice: { type: Number, required: true },
    isActive: { type: Boolean, default: true },
    triggered: { type: Boolean, default: false },
    triggeredAt: { type: Date },
    triggeredPrice: { type: Number },
    acknowledged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const AlertModel = mongoose.models.Alert || mongoose.model<IAlert>('Alert', AlertSchema);
