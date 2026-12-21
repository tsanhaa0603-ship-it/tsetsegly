import mongoose from 'mongoose'

const FlowerSchema = new mongoose.Schema(
  {
    id: String,
    name: String,
    emoji: String,
    color: String,
    hex: String,
    image: String,
    price: Number,
    qty: Number,
  },
  { _id: false }
)

/* Хүргэлтийн мэдээлэл — Tsetsegly салбар дэлгүүргүй тул
   бүх захиалга хүргэлтээр очно. */
const DeliverySchema = new mongoose.Schema(
  {
    zone: { type: String, default: '' },           // дүүргийн id (delivery.js-ийн DELIVERY_ZONES)
    address: { type: String, default: '' },        // хороо, байр, орц, тоот
    note: { type: String, default: '' },           // орцны код, чиглүүлэг
    recipientName: { type: String, default: '' },
    recipientPhone: { type: String, default: '' },
    surprise: { type: Boolean, default: false },   // хүлээн авагчид урьдчилж залгахгүй
    date: { type: String, default: '' },           // YYYY-MM-DD
    slot: { type: String, default: '' },           // цагийн хуваарийн id
  },
  { _id: false }
)

const OrderSchema = new mongoose.Schema(
  {
    // ── Баглааны бүрэлдэхүүн ──
    flowers: { type: [FlowerSchema], default: [] },
    // Бэлэн баглаа бол захиалах үеийн нэр, үнийг хадгална (каталог дараа өөрчлөгдөж болно)
    readyBouquet: {
      id: { type: String, default: '' },
      name: { type: String, default: '' },
      contents: { type: String, default: '' },
      price: { type: Number, default: 0 },
    },
    bouquetShape: { type: String, default: '' },
    wrapType: { type: String, default: '' }, // 'simple' | 'fancy'
    wrapping: { type: String, default: '' },
    ribbon: { type: String, default: '' },

    // ── NFC / дижитал бэлэг ──
    nfcText: { type: String, default: '' },
    music: { type: String, default: '' },          // Spotify / YouTube линк
    recipientName: { type: String, default: '' },
    letterText: { type: String, default: '' },
    letterFont: { type: String, default: 'elegant' },
    photos: { type: [String], default: [] },        // base64 зургууд

    // ── Хүргэлт ──
    delivery: { type: DeliverySchema, default: () => ({}) },
    deliveryFee: { type: Number, default: 0 },

    // ── Үнэ ба захиалагч ──
    totalPrice: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },          // хямдралаар хасагдсан дүн
    promo: { type: String, default: '' },            // хямдралын нэр (жишээ: "Өвлийн хямдрал −20%")
    // ── Бүртгэлтэй үйлчлүүлэгч, баяр, хямдралын код ──
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', default: null, index: true },
    occasion: {
      type: { type: String, default: '' },          // services/occasions.js-ийн id
      relation: { type: String, default: '' },      // хэнд: ээж, эхнэр...
    },
    couponCode: { type: String, default: '' },
    customerName: { type: String, required: true },
    customerPhone: { type: String, required: true, index: true },

    // ── Захиалгын явц ──
    status: {
      type: String,
      enum: ['new', 'preparing', 'ready', 'delivered'],
      default: 'new',
    },

    // ── QPay төлбөр ──
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
    qpayInvoiceId: { type: String, default: '' },   // QPay-ийн буцаасан invoice_id
    paidAmount: { type: Number, default: 0 },        // бодитоор төлөгдсөн дүн
    paidAt: { type: Date, default: null },           // төлбөр баталгаажсан огноо
    stockDeducted: { type: Boolean, default: false }, // цэцгийн үлдэгдлээс хассан эсэх (давхар хасахгүй)
  },
  { timestamps: true }
)

export default mongoose.model('Order', OrderSchema)
