const express = require('express');

const verifyToken = require('../middleware/verifyToken');
const {
  listNotifications,
  markAllRead,
  markOneRead,
  removeOne,
} = require('../controllers/notificationController');

const router = express.Router();

router.get('/', verifyToken, listNotifications);
router.put('/read-all', verifyToken, markAllRead);
router.put('/:id/read', verifyToken, markOneRead);
router.delete('/:id', verifyToken, removeOne);

module.exports = router;
