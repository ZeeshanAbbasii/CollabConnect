const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  avatar: { type: String, default: '' },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isOnline: { type: Boolean, default: false },
  rooms: [
    {
      roomId: { type: String, required: true },
      name: { type: String, default: '' },
      role: { type: String, enum: ['admin', 'member'], default: 'admin' }, // Room-specific role
      members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // Room members
    },
  ],
  refreshTokenHash: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', UserSchema);
