const User = require('../models/User');
const Message = require('../models/Message');
const Document = require('../models/Document');

async function listUsers(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '10', 10), 1), 50);
    const search = (req.query.search || '').trim();

    const query = search
      ? {
          $or: [
            { username: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-passwordHash -refreshTokenHash')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(query),
    ]);

    return res.json({ users, page, limit, total, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.json({ message: 'User deleted' });
  } catch (err) {
    next(err);
  }
}

async function stats(req, res, next) {
  try {
    const [
      totalUsers,
      totalMessages,
      totalDocuments,
      totalFiles,
      onlineUsers,
    ] = await Promise.all([
      User.countDocuments({}),
      Message.countDocuments({}),
      Document.countDocuments({}),
      0, // Files count - set to 0 for now since there's no file model
      User.countDocuments({ isOnline: true }),
    ]);

    return res.json({
      totalUsers,
      totalMessages,
      totalDocuments,
      totalFiles,
      onlineUsers,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  deleteUser,
  stats,
};
