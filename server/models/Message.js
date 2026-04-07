const mongoose = require('mongoose');

const { Schema } = mongoose;

const MessageSchema = new Schema({
  senderId: { type: Schema.Types.ObjectId, ref: 'User' },
  receiverId: { type: Schema.Types.ObjectId, ref: 'User' },
  roomId: { type: String },
  message: { type: String, required: true, trim: true },
  type: { type: String, enum: ['private', 'group'], required: true },
  status: { type: String, enum: ['sent', 'delivered', 'read'], default: 'sent' },
  timestamp: { type: Date, default: Date.now },
});

MessageSchema.index({ senderId: 1, receiverId: 1, timestamp: -1 });
MessageSchema.index({ roomId: 1, timestamp: -1 });

module.exports = mongoose.model('Message', MessageSchema);
