const { validationResult } = require('express-validator');

const Message = require('../models/Message');
const User = require('../models/User');

async function listUsers(req, res, next) {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('username email avatar role isOnline createdAt')
      .sort({ isOnline: -1, username: 1 });

    return res.json({ users });
  } catch (err) {
    next(err);
  }
}

async function getPrivateHistory(req, res, next) {
  try {
    const { userId } = req.params;

    const messages = await Message.find({
      type: 'private',
      $or: [
        { senderId: req.user._id, receiverId: userId },
        { senderId: userId, receiverId: req.user._id },
      ],
    })
      .sort({ timestamp: 1 })
      .populate('senderId', 'username avatar')
      .populate('receiverId', 'username avatar');

    return res.json({ messages });
  } catch (err) {
    next(err);
  }
}

async function getRoomHistory(req, res, next) {
  try {
    const { roomId } = req.params;

    const messages = await Message.find({ type: 'group', roomId })
      .sort({ timestamp: 1 })
      .populate('senderId', 'username avatar');

    return res.json({ messages });
  } catch (err) {
    next(err);
  }
}

async function listRooms(req, res, next) {
  try {
    const me = await User.findById(req.user._id).select('rooms');
    return res.json({ rooms: me?.rooms || [] });
  } catch (err) {
    next(err);
  }
}

async function createRoom(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { roomId, name } = req.body;

    const exists = await User.findOne({ _id: req.user._id, 'rooms.roomId': roomId });
    if (exists) {
      return res.status(409).json({ message: 'Room already exists' });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { 
        $push: { 
          rooms: { 
            roomId, 
            name, 
            role: 'admin', // Creator is admin
            members: [] // Start with empty members list
          } 
        } 
      },
      { new: true }
    ).select('rooms');

    return res.status(201).json({ rooms: updated.rooms });
  } catch (err) {
    next(err);
  }
}

async function addMemberToRoom(req, res, next) {
  try {
    const { roomId } = req.params;
    const { userId } = req.body;

    // Check if requester is admin of the room
    const requesterRoom = await User.findOne({ 
      _id: req.user._id, 
      'rooms.roomId': roomId,
      'rooms.role': 'admin'
    });

    if (!requesterRoom) {
      return res.status(403).json({ message: 'Only room admins can add members' });
    }

    // Check if user exists
    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Add user to room (as member)
    await User.findByIdAndUpdate(
      userId,
      { 
        $push: { 
          rooms: { 
            roomId, 
            name: requesterRoom.rooms.find(r => r.roomId === roomId).name,
            role: 'member',
            members: []
          } 
        } 
      },
      { new: true }
    );

    // Add user to creator's room members list
    await User.findByIdAndUpdate(
      req.user._id,
      { $push: { 'rooms.$[room].members': userId } },
      { arrayFilters: [{ 'room.roomId': roomId }] }
    );

    return res.json({ message: 'Member added successfully' });
  } catch (err) {
    next(err);
  }
}

async function removeMemberFromRoom(req, res, next) {
  try {
    const { roomId, userId } = req.params;

    // Check if requester is admin of the room
    const requesterRoom = await User.findOne({ 
      _id: req.user._id, 
      'rooms.roomId': roomId,
      'rooms.role': 'admin'
    });

    if (!requesterRoom) {
      return res.status(403).json({ message: 'Only room admins can remove members' });
    }

    // Remove user from room
    await User.findByIdAndUpdate(
      userId,
      { $pull: { rooms: { roomId } } }
    );

    // Remove user from creator's room members list
    await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { 'rooms.$[room].members': userId } },
      { arrayFilters: [{ 'room.roomId': roomId }] }
    );

    return res.json({ message: 'Member removed successfully' });
  } catch (err) {
    next(err);
  }
}

async function updateMemberRole(req, res, next) {
  try {
    const { roomId, userId } = req.params;
    const { role } = req.body;

    // Check if requester is admin of the room
    const requesterRoom = await User.findOne({ 
      _id: req.user._id, 
      'rooms.roomId': roomId,
      'rooms.role': 'admin'
    });

    if (!requesterRoom) {
      return res.status(403).json({ message: 'Only room admins can update roles' });
    }

    // Update member role
    await User.updateOne(
      { _id: userId, 'rooms.roomId': roomId },
      { $set: { 'rooms.$.role': role } }
    );

    return res.json({ message: 'Member role updated successfully' });
  } catch (err) {
    next(err);
  }
}

async function getRoomMembers(req, res, next) {
  try {
    const { roomId } = req.params;

    // Get user's room info
    const userRoom = await User.findOne({ 
      _id: req.user._id, 
      'rooms.roomId': roomId 
    }).select('rooms.$');

    if (!userRoom) {
      return res.status(404).json({ message: 'Room not found' });
    }

    const room = userRoom.rooms[0];
    
    // Get all members with their details
    const members = await User.find({
      _id: { $in: room.members }
    }).select('username avatar isOnline role');

    // Also include the room creator
    const creator = await User.findById(req.user._id).select('username avatar isOnline role');

    return res.json({ 
      members: [creator, ...members],
      userRole: room.role
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listUsers,
  getPrivateHistory,
  getRoomHistory,
  listRooms,
  createRoom,
  addMemberToRoom,
  removeMemberFromRoom,
  updateMemberRole,
  getRoomMembers,
};
