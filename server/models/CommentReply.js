import mongoose from 'mongoose'

/* FB / IG постын коммент бүрийг нэг л удаа боловсруулна (Meta webhook давтагддаг). */
const CommentReplySchema = new mongoose.Schema(
  {
    commentId: { type: String, required: true, unique: true },
    channel: { type: String, enum: ['facebook', 'instagram'], required: true },
    text: { type: String, default: '' },
    from: { type: String, default: '' },
    reply: { type: String, default: '' },
    // replied — bot хариулсан; handoff — хүнд шилжүүлсэн; skipped — хариулаагүй; failed
    status: { type: String, default: 'replied' },
  },
  { timestamps: true }
)

export default mongoose.model('CommentReply', CommentReplySchema)
