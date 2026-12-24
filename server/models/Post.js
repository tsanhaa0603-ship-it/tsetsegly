import mongoose from 'mongoose'

/* Facebook Page + Instagram-д гаргах пост.
   Явц: generating → draft (Telegram-д зөвшөөрөл хүлээж байна) → published
        эсвэл skipped / failed. */
const PostSchema = new mongoose.Schema(
  {
    topic: { type: String, default: '' }, // сэдэв (өдрийн сэдэв эсвэл /post-оор өгсөн)
    caption: { type: String, default: '' },
    imagePrompt: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    images: { type: [String], default: [] }, // олон зурагтай (carousel) пост — 2–10 JPEG, imageUrl = эхнийх
    hfRequestId: { type: String, default: '' }, // Higgsfield-ийн дуусаагүй зураг
    status: {
      type: String,
      enum: ['generating', 'draft', 'published', 'skipped', 'failed'],
      default: 'generating',
      index: true,
    },
    // Telegram дээрх ноорог мессеж (товч дарах, reply хийхэд хэрэгтэй)
    tgChatId: { type: String, default: '' },
    tgMessageId: { type: Number, default: 0, index: true },
    fbPostId: { type: String, default: '' },
    igMediaId: { type: String, default: '' },
    publishedAt: { type: Date, default: null },
    error: { type: String, default: '' },
  },
  { timestamps: true }
)

export default mongoose.model('Post', PostSchema)
