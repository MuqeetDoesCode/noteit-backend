const fs = require('fs').promises;
const path = require('path');

// For demo purposes, we'll use local file storage
// In production, you would use AWS S3 or Cloudinary

const UPLOAD_DIR = path.join(__dirname, '../uploads');

// Ensure upload directory exists
const ensureUploadDir = async () => {
  try {
    await fs.access(UPLOAD_DIR);
  } catch {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
};

const storage = {
  // Upload file to storage (local filesystem for demo)
  uploadToStorage: async (buffer, fileName, mimetype) => {
    try {
      await ensureUploadDir();
      const filePath = path.join(UPLOAD_DIR, fileName);
      await fs.writeFile(filePath, buffer);
      
      // Return the file path/URL
      return `/uploads/${fileName}`;
    } catch (error) {
      console.error('Error uploading to storage:', error);
      throw new Error('Failed to upload file to storage');
    }
  },

  // Get file URL (for local storage, this would be a local path)
  getFileUrl: (filePath) => {
    if (filePath.startsWith('http')) {
      // External URL (S3, Cloudinary, etc.)
      return filePath;
    }
    
    // Local file - construct full URL
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    return `${baseUrl}${filePath}`;
  },

  // Delete file from storage
  deleteFromStorage: async (filePath) => {
    try {
      if (!filePath.startsWith('http')) {
        const fullPath = path.join(__dirname, '../', filePath);
        await fs.unlink(fullPath);
      }
    } catch (error) {
      console.error('Error deleting from storage:', error);
      // Don't throw error for file deletion failures
    }
  }
};

// AWS S3 Configuration (uncomment and configure for production)
/*
const AWS = require('aws-sdk');

const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION
});

storage.uploadToStorage = async (buffer, fileName, mimetype) => {
  const params = {
    Bucket: process.env.S3_BUCKET_NAME,
    Key: fileName,
    Body: buffer,
    ContentType: mimetype,
    ACL: 'public-read'
  };

  try {
    const result = await s3.upload(params).promise();
    return result.Location;
  } catch (error) {
    console.error('S3 upload error:', error);
    throw error;
  }
};
*/

// Cloudinary Configuration (uncomment and configure for production)
/*
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

storage.uploadToStorage = async (buffer, fileName, mimetype) => {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      {
        resource_type: 'auto',
        public_id: fileName.split('.')[0],
        folder: 'uninotes'
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result.secure_url);
        }
      }
    ).end(buffer);
  });
};
*/

module.exports = storage;