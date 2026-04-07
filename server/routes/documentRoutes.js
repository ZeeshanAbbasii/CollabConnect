const express = require('express');
const { body } = require('express-validator');

const verifyToken = require('../middleware/verifyToken');
const {
  createDoc,
  listDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  addCollaborator,
} = require('../controllers/documentController');

const router = express.Router();

router.post('/', verifyToken, [body('title').trim().notEmpty().withMessage('title is required')], createDoc);
router.get('/', verifyToken, listDocs);
router.get('/:id', verifyToken, getDoc);
router.put(
  '/:id',
  verifyToken,
  [
    body('title').optional().isString().withMessage('title must be a string'),
    body('content').optional().isString().withMessage('content must be a string'),
  ],
  updateDoc
);
router.delete('/:id', verifyToken, deleteDoc);
router.post(
  '/:id/collaborators',
  verifyToken,
  [body('email').isEmail().withMessage('valid email is required')],
  addCollaborator
);

module.exports = router;
