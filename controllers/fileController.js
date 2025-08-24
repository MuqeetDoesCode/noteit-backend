const { v4: uuidv4 } = require('uuid');
const fileModel = require('../models/fileModel');
const { uploadToStorage, getFileUrl } = require('../utils/storage');

const fileController = {
  // Get all files with optional filtering
  getAllFiles: async (req, res) => {
    try {
      const filters = {
        university: req.query.university,
        department: req.query.department,
        semester: req.query.semester ? parseInt(req.query.semester) : undefined,
        subject: req.query.subject,
        year: req.query.year ? parseInt(req.query.year) : undefined,
        type: req.query.type
      };

      // Remove undefined filters
      Object.keys(filters).forEach(key => 
        filters[key] === undefined && delete filters[key]
      );

      const files = await fileModel.getAllFiles(filters);
      res.json(files);
    } catch (error) {
      console.error('Error fetching files:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Failed to fetch files' 
      });
    }
  },

  // Upload a new file
  uploadFile: async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ 
          success: false, 
          message: 'No file provided' 
        });
      }

      const {
        title,
        university,
        department,
        semester,
        subject,
        type,
        year,
        uploaded_by
      } = req.body;

      // Validate required fields
      if (!title || !university || !department || !semester || !subject || !uploaded_by) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields'
        });
      }

      // Generate unique filename
      const fileId = uuidv4();
      const fileExtension = req.file.originalname.split('.').pop();
      const fileName = `${fileId}.${fileExtension}`;

      // Upload file to storage
      const fileUrl = await uploadToStorage(req.file.buffer, fileName, req.file.mimetype);

      // Save file metadata to database
      const fileData = {
        id: fileId,
        title,
        university,
        department,
        semester: parseInt(semester),
        subject,
        type,
        year: parseInt(year),
        file_size: formatFileSize(req.file.size),
        uploaded_by,
        file_url: fileUrl,
        uploaded_at: new Date().toISOString()
      };

      const createdFile = await fileModel.createFile(fileData);

      res.status(201).json({
        success: true,
        message: 'File uploaded successfully',
        file: createdFile
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload file'
      });
    }
  },

  // Get download URL for a file
  getDownloadUrl: async (req, res) => {
    try {
      const { id } = req.params;
      const file = await fileModel.getFileById(id);

      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      const downloadUrl = getFileUrl(file.file_url);

      res.json({
        success: true,
        downloadUrl,
        filename: file.title
      });
    } catch (error) {
      console.error('Error getting download URL:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get download URL'
      });
    }
  },

  // Get shareable link for a file
  getShareUrl: async (req, res) => {
    try {
      const { id } = req.params;
      const file = await fileModel.getFileById(id);

      if (!file) {
        return res.status(404).json({
          success: false,
          message: 'File not found'
        });
      }

      const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const shareUrl = `${baseUrl}/file/${id}`;

      res.json({
        success: true,
        shareUrl,
        file: {
          title: file.title,
          type: file.type,
          subject: file.subject
        }
      });
    } catch (error) {
      console.error('Error getting share URL:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get share URL'
      });
    }
  }
};

// Helper function to format file size
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

module.exports = fileController;