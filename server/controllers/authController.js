const bcrypt = require('bcrypt');
const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs').promises;

const User = require('../models/User');
const { buildAuthTokens } = require('../utils/generateToken');

const AVATAR_DIR = path.join(__dirname, '../uploads/avatars');

async function ensureAvatarDir() {
  try {
    await fs.access(AVATAR_DIR);
  } catch (error) {
    await fs.mkdir(AVATAR_DIR, { recursive: true });
  }
}

function buildSafeFilename(originalName) {
  const ext = path.extname(originalName || '').toLowerCase();
  const base = Math.random().toString(36).substring(2) + Date.now();
  return `${base}${ext}`;
}

function sanitizeUser(userDoc) {
  const user = userDoc.toObject ? userDoc.toObject() : userDoc;
  delete user.passwordHash;
  delete user.refreshTokenHash;
  return user;
}

async function register(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { username, email, password } = req.body;

    const existingEmail = await User.findOne({ email: email.toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(409).json({ message: 'Username already in use' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email: email.toLowerCase(),
      passwordHash,
    });

    // Don't return tokens for registration - user must login separately
    return res.status(201).json({
      message: 'Registration successful. Please login to continue.',
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const tokens = buildAuthTokens(user, process.env.JWT_SECRET);
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    user.refreshTokenHash = refreshTokenHash;
    await user.save();

    return res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshTokenHash: '' });
    }

    return res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}

async function me(req, res, next) {
  try {
    return res.json({ user: sanitizeUser(req.user) });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { refreshToken } = req.body;
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user || !user.refreshTokenHash) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const ok = await bcrypt.compare(refreshToken, user.refreshTokenHash);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const tokens = buildAuthTokens(user, process.env.JWT_SECRET);
    user.refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10);
    await user.save();

    return res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return res.status(401).json({ message: 'Invalid refresh token' });
  }
}

async function updateProfile(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }

    const { username } = req.body;
    let avatar = req.body.avatar;

    // Handle avatar deletion
    if (req.body.deleteAvatar === 'true') {
      // Delete existing avatar file if it exists
      const user = await User.findById(req.user._id);
      if (user.avatar) {
        try {
          const avatarPath = user.avatar.startsWith('/api/avatars/') 
            ? path.join(AVATAR_DIR, user.avatar.replace('/api/avatars/', ''))
            : null;
          if (avatarPath) {
            await fs.unlink(avatarPath);
          }
        } catch (error) {
          console.log('Failed to delete avatar file:', error.message);
        }
      }
      avatar = null;
    }

    // Handle file upload for avatar
    if (req.file) {
      await ensureAvatarDir();
      
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(req.file.mimetype)) {
        return res.status(400).json({ message: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed' });
      }

      if (req.file.size > 5 * 1024 * 1024) { // 5MB limit
        return res.status(400).json({ message: 'File too large. Maximum size is 5MB' });
      }

      const filename = buildSafeFilename(req.file.originalname);
      const filePath = path.join(AVATAR_DIR, filename);
      
      await fs.writeFile(filePath, req.file.buffer);
      avatar = `/api/avatars/${filename}`;
    }

    if (username && username !== req.user.username) {
      const existingUsername = await User.findOne({ username });
      if (existingUsername) {
        return res.status(409).json({ message: 'Username already in use' });
      }
    }

    const updateData = {
      ...(username ? { username } : {}),
      ...(avatar !== undefined ? { avatar } : {}),
    };

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true }
    ).select('-passwordHash -refreshTokenHash');

    return res.json({ user: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  me,
  refresh,
  updateProfile,
};
