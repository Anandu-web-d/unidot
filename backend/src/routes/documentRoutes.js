const express = require('express');
const router = express.Router();
const {
  uploadDocument,
  getDocuments,
  getDocument,
  semanticSearch,
  getRecommendations,
  getPendingDocuments,
  approveDocument,
  rejectDocument,
  getTrendingDocuments,
  getBooks,
  downloadDocument,
} = require('../controllers/documentController');
const { protect, authorize } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Cover images directory
const coversDir = path.join(__dirname, '../../uploads/covers');
if (!fs.existsSync(coversDir)) {
  fs.mkdirSync(coversDir, { recursive: true });
}

// Configure multer for file uploads (both PDF and cover image)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'coverImage') {
      cb(null, coversDir);
    } else {
      cb(null, uploadsDir);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'coverImage') {
      // Cover image: accept images
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Cover image must be an image file'), false);
      }
    } else {
      // PDF file
      if (file.mimetype === 'application/pdf') {
        cb(null, true);
      } else {
        cb(new Error('Only PDF files are allowed'), false);
      }
    }
  },
});

// ── Public Routes ──────────────────────────────────────────

// Articles/documents (public)
router.get('/articles', getDocuments);
router.get('/articles/:id', getDocument);
router.post('/articles/search', semanticSearch);

// Trending & Books (public)
router.get('/trending', getTrendingDocuments);
router.get('/books', getBooks);

// ── Protected Routes ───────────────────────────────────────

router.get('/', protect, getDocuments);
router.get('/recommendations', protect, getRecommendations);
router.post('/search', protect, semanticSearch);

// Admin document management
router.get('/pending', protect, authorize('admin'), getPendingDocuments);
router.post('/:id/approve', protect, authorize('admin'), approveDocument);
router.post('/:id/reject', protect, authorize('admin'), rejectDocument);

// Download tracking (authenticated)
router.post('/:id/download', protect, downloadDocument);

router.get('/:id', protect, getDocument);

// Upload with both PDF and optional cover image
router.post(
  '/upload',
  protect,
  upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'coverImage', maxCount: 1 },
  ]),
  uploadDocument,
);

module.exports = router;
