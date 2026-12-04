import mongoose, { Schema } from 'mongoose';
const AlertSchema = new Schema({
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
}, { timestamps: true });
export const AlertModel = mongoose.models.Alert || mongoose.model('Alert', AlertSchema);
