import mongoose from 'mongoose'

/* Бүртгэлтэй үйлчлүүлэгч — утас + нууц үгээр нэвтэрнэ */
const CustomerSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true, index: true }, // 8 оронтой
    name: { type: String, default: '' },
    email: { type: String, default: '' },
    passwordHash: { type: String, required: true, select: false },
    // Баярын сануулга, санал SMS-ээр авахыг зөвшөөрсөн эсэх
    marketingConsent: { type: Boolean, default: false },
    consentAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
)

export default mongoose.model('Customer', CustomerSchema)
