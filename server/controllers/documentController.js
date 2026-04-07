const { validationResult } = require('express-validator');

const Document = require('../models/Document');
const User = require('../models/User');
const Notification = require('../models/Notification');

async function createDoc(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { title } = req.body;

    const doc = await Document.create({
      title,
      ownerId: req.user._id,
    });

    return res.status(201).json({ document: doc });
  } catch (err) {
    next(err);
  }
}

async function listDocs(req, res, next) {
  try {
    const documents = await Document.find({
      $or: [{ ownerId: req.user._id }, { collaborators: req.user._id }],
    })
      .sort({ lastUpdated: -1 })
      .populate('ownerId', 'username avatar')
      .populate('collaborators', 'username avatar');

    return res.json({ documents });
  } catch (err) {
    next(err);
  }
}

async function getDoc(req, res, next) {
  try {
    const { id } = req.params;

    const document = await Document.findById(id)
      .populate('ownerId', 'username avatar')
      .populate('collaborators', 'username avatar');

    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const canAccess =
      document.ownerId._id.toString() === req.user._id.toString() ||
      document.collaborators.some((c) => c._id.toString() === req.user._id.toString());

    if (!canAccess) {
      return res.status(403).json({ message: 'Access denied' });
    }

    return res.json({ document });
  } catch (err) {
    next(err);
  }
}

async function updateDoc(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { title, content } = req.body;

    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const canEdit =
      document.ownerId.toString() === req.user._id.toString() ||
      document.collaborators.some((c) => c.toString() === req.user._id.toString());

    if (!canEdit) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (typeof title === 'string' && title.trim()) {
      document.title = title.trim();
    }

    if (typeof content === 'string') {
      document.content = content;
    }

    document.lastUpdated = new Date();
    await document.save();

    return res.json({ document });
  } catch (err) {
    next(err);
  }
}

async function deleteDoc(req, res, next) {
  try {
    const { id } = req.params;

    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (document.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only owner can delete document' });
    }

    await Document.deleteOne({ _id: id });

    return res.json({ message: 'Document deleted' });
  } catch (err) {
    next(err);
  }
}

async function addCollaborator(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { id } = req.params;
    const { email } = req.body;

    const document = await Document.findById(id);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    if (document.ownerId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only owner can add collaborators' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'Owner is already a collaborator' });
    }

    const already = document.collaborators.some((c) => c.toString() === user._id.toString());
    if (already) {
      return res.status(409).json({ message: 'User is already a collaborator' });
    }

    document.collaborators.push(user._id);
    document.lastUpdated = new Date();
    await document.save();

    const notification = await Notification.create({
      userId: user._id,
      type: 'document',
      message: `You were added as a collaborator to "${document.title}"`,
      link: `/documents/${document._id.toString()}`,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(user._id.toString()).emit('notify', notification);
    }

    const populated = await Document.findById(id)
      .populate('ownerId', 'username avatar')
      .populate('collaborators', 'username avatar');

    return res.json({ document: populated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createDoc,
  listDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  addCollaborator,
};
