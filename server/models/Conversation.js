import mongoose from 'mongoose'

/* Messenger-ийн харилцагч бүрийн харилцан ярианы түүх.
   psid — Page-scoped user ID (Facebook-ээс ирдэг, тухайн Page-д л хүчинтэй). */
const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    text: { type: String, default: '' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
)

const ConversationSchema = new mongoose.Schema(
  {
    // Messenger: PSID, Instagram: "ig:" + IGSID (хоёр суваг давхцахгүй)
    psid: { type: String, required: true, unique: true, index: true },
    channel: { type: String, enum: ['messenger', 'instagram'], default: 'messenger' },
    messages: { type: [MessageSchema], default: [] },
    // Энэ хугацаа хүртэл bot хариулахгүй (хүн хариуцаж байна)
    pausedUntil: { type: Date, default: null },
    // Давхар боловсруулалтаас сэргийлэх: сүүлд ирсэн мессежийн id-ууд
    seenMids: { type: [String], default: [] },
    // Bot-ын илгээсэн мессежийн id-ууд — echo ирэхэд "эзэн гараар бичсэн" гэж андуурахгүйн тулд
    botMids: { type: [String], default: [] },
  },
  { timestamps: true }
)

export default mongoose.model('Conversation', ConversationSchema)
