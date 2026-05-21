const express = require('express');
const router = express.Router();
const { body, param } = require('express-validator');
const { validateRequest } = require('../middleware/validateRequest');
const { chat, summarizeDocument, generateCitation, getChatHistory } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.post(
  '/chat',
  protect,
  [
    body('message').notEmpty().withMessage('Message is required').trim().escape(),
    body('context').optional().trim().escape(),
    body('documentId').optional().isMongoId().withMessage('Invalid document ID'),
  ],
  validateRequest,
  chat
);

router.get('/history', protect, getChatHistory);

router.post(
  '/summarize/:documentId',
  protect,
  [
    param('documentId').isMongoId().withMessage('Invalid document ID'),
  ],
  validateRequest,
  summarizeDocument
);

router.post(
  '/citation',
  protect,
  [
    body('documentId').isMongoId().withMessage('Invalid document ID'),
    body('style').optional().isIn(['APA', 'MLA', 'Chicago']).withMessage('Invalid citation style'),
  ],
  validateRequest,
  generateCitation
);

module.exports = router;

