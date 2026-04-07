const express = require('express');
const { body } = require('express-validator');

const verifyToken = require('../middleware/verifyToken');
const {
  listUsers,
  getPrivateHistory,
  getRoomHistory,
  listRooms,
  createRoom,
  addMemberToRoom,
  removeMemberFromRoom,
  updateMemberRole,
  getRoomMembers,
} = require('../controllers/messageController');

const router = express.Router();

router.get('/users', verifyToken, listUsers);
router.get('/private/:userId', verifyToken, getPrivateHistory);
router.get('/room/:roomId', verifyToken, getRoomHistory);
router.get('/rooms', verifyToken, listRooms);
router.get('/room/:roomId/members', verifyToken, getRoomMembers);

router.post(
  '/room',
  verifyToken,
  [
    body('roomId').trim().notEmpty().withMessage('roomId is required'),
    body('name').trim().notEmpty().withMessage('name is required'),
  ],
  createRoom
);

router.post(
  '/room/:roomId/members',
  verifyToken,
  [body('userId').notEmpty().withMessage('userId is required')],
  addMemberToRoom
);

router.delete('/room/:roomId/members/:userId', verifyToken, removeMemberFromRoom);

router.put(
  '/room/:roomId/members/:userId/role',
  verifyToken,
  [body('role').isIn(['admin', 'member']).withMessage('role must be admin or member')],
  updateMemberRole
);

module.exports = router;
