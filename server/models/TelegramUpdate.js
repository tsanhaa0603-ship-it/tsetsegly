import mongoose from 'mongoose'

/* Telegram webhook давтагдвал (timeout-ийн дараа дахин илгээдэг) нэг update-ийг
   хоёр удаа боловсруулахгүйн тулд. 3 хоногийн дараа автоматаар устна. */
const TelegramUpdateSchema = new mongoose.Schema({
  updateId: { type: Number, required: true, unique: true },
  at: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 3 },
})

export default mongoose.model('TelegramUpdate', TelegramUpdateSchema)
