const express = require('express');
const { body } = require('express-validator');
const multer = require('multer');
const path = require('path');

const verifyToken = require('../middleware/verifyToken');
const {
  register,
  login,
  logout,
  me,
  refresh,
  updateProfile,
} = require('../controllers/authController');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

router.post(
  '/register',
  [
    body('username').trim().notEmpty().withMessage('username is required'),
    body('email').isEmail().withMessage('valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('password must be at least 6 chars'),
  ],
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('valid email is required'),
    body('password').notEmpty().withMessage('password is required'),
  ],
  login
);

router.post('/logout', verifyToken, logout);

router.get('/me', verifyToken, me);

router.post(
  '/refresh',
  [body('refreshToken').notEmpty().withMessage('refreshToken is required')],
  refresh
);

router.put(
  '/update',
  verifyToken,
  upload.single('avatar'),
  [
    body('username').optional().trim().isLength({ min: 3 }).withMessage('username must be at least 3 chars'),
  ],
  updateProfile
);

module.exports = router;
