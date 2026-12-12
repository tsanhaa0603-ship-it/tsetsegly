import mongoose from 'mongoose'

/* Үйлчлүүлэгчийн календарь дээрх баяр/тэмдэглэлт өдөр.
   Жил бүр давтагдах өдрийг сар+өдрөөр, нэг удаагийнхыг year-тай хадгална. */
const OccasionSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
    type: { type: String, default: 'other' },        // services/occasions.js OCCASION_TYPES-ийн id
    title: { type: String, default: '' },            // "Ээжийн төрсөн өдөр"
    recipientName: { type: String, default: '' },    // хэнд
    relation: { type: String, default: '' },         // ээж, эхнэр, найз...
    month: { type: Number, required: true, min: 1, max: 12 },
    day: { type: Number, required: true, min: 1, max: 31 },
    year: { type: Number, default: null },           // null = жил бүр давтагдана
    note: { type: String, default: '' },
    source: { type: String, enum: ['manual', 'order'], default: 'manual' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    remind: { type: Boolean, default: true },
    lastRemindedFor: { type: String, default: '' },  // сануулга явуулсан баярын огноо (YYYY-MM-DD)
  },
  { timestamps: true }
)

OccasionSchema.index({ month: 1, day: 1 })

export default mongoose.model('Occasion', OccasionSchema)
