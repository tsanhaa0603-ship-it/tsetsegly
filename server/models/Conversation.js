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
    psid: { type: String, required: true, unique: true, index: true },
    messages: { type: [MessageSchema], default: [] },
    // Энэ хугацаа хүртэл bot хариулахгүй (хүн хариуцаж байна)
    pausedUntil: { type: Date, default: null },
    // Давхар боловсруулалтаас сэргийлэх: сүүлд ирсэн мессежийн id-ууд
    seenMids: { type: [String], default: [] },
  },
  { timestamps: true }
)

export default mongoose.model('Conversation', ConversationSchema)
