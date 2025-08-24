const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const fileController = require('../controllers/fileController');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, PPT, PPTX, PNG, and JPG files are allowed.'), false);
    }
  }
});

// Rate limiting for upload endpoint
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 uploads per windowMs
  message: 'Too many upload attempts, please try again later.'
});

// Routes
router.get('/files', fileController.getAllFiles);
router.post('/upload', uploadLimiter, upload.single('file'), fileController.uploadFile);
router.get('/download/:id', fileController.getDownloadUrl);
router.get('/share/:id', fileController.getShareUrl);

module.exports = router;