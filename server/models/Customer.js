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
    // Нууц үг таах оролдлогоос хамгаална: 5 удаа буруу бол 15 минут түгжинэ
    failedLogins: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, default: null, select: false },
  },
  { timestamps: true }
)

export default mongoose.model('Customer', CustomerSchema)
