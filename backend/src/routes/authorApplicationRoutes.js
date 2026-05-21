const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const {
  submitApplication,
  getApplications,
  getApplication,
  approveApplication,
  rejectApplication,
  getMyApplicationStatus,
} = require('../controllers/authorApplicationController');
const { protect, authorize } = require('../middleware/auth');

// Create applications uploads dir
const appsDir = path.join(__dirname, '../../uploads/applications');
if (!fs.existsSync(appsDir)) {
  fs.mkdirSync(appsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, appsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'app-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF, Word, and image files are allowed'), false);
  },
});

// Public: Submit application (optional auth)
router.post('/', upload.single('document'), submitApplication);

// Protected: Check own application status
router.get('/my-status', protect, getMyApplicationStatus);

// Admin only
router.get('/', protect, authorize('admin'), getApplications);
router.get('/:id', protect, authorize('admin'), getApplication);
router.put('/:id/approve', protect, authorize('admin'), approveApplication);
router.put('/:id/reject', protect, authorize('admin'), rejectApplication);

module.exports = router;
