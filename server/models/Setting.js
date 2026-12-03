import mongoose from 'mongoose'

/* Энгийн key → value тохиргоо (жишээ нь /style-оор хадгалсан постын дүрэм) */
const SettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: String, default: '' },
  },
  { timestamps: true }
)

export default mongoose.model('Setting', SettingSchema)
