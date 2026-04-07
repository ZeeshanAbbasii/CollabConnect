const express = require('express');

const verifyToken = require('../middleware/verifyToken');
const verifyAdmin = require('../middleware/verifyAdmin');
const { listUsers, deleteUser, stats } = require('../controllers/adminController');

const router = express.Router();

router.get('/users', verifyToken, verifyAdmin, listUsers);
router.delete('/users/:id', verifyToken, verifyAdmin, deleteUser);
router.get('/stats', verifyToken, verifyAdmin, stats);

module.exports = router;
