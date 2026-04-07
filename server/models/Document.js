const mongoose = require('mongoose');

const { Schema } = mongoose;

const DocumentSchema = new Schema({
  title: { type: String, required: true, trim: true },
  content: { type: String, default: '' },
  ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
  collaborators: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  lastUpdated: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Document', DocumentSchema);
