import mongoose from 'mongoose'

/* Баярын сануулгаар өгөх нэг удаагийн хямдралын код.
   Энэ коллекц нь сануулгын бүртгэл (log)-ийн үүргийг давхар гүйцэтгэнэ. */
const CouponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    percent: { type: Number, default: 20 },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', index: true },
    occasion: { type: mongoose.Schema.Types.ObjectId, ref: 'Occasion' },
    occasionDate: { type: String, default: '' },     // YYYY-MM-DD
    occasionTitle: { type: String, default: '' },
    suggestedBouquet: { type: String, default: '' }, // ReadyBouquet slug
    expiresAt: { type: Date, required: true },
    usedAt: { type: Date, default: null },
    usedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    // Сануулга хэрхэн очсон: sms | manual (SMS тохируулаагүй — admin-д Telegram-аар) | failed
    sentVia: { type: String, default: '' },
    sentError: { type: String, default: '' },
    message: { type: String, default: '' },
  },
  { timestamps: true }
)

export default mongoose.model('Coupon', CouponSchema)
