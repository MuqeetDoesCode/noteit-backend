const db = require('../utils/db');

const fileModel = {
  // Get all files with optional filters
  getAllFiles: async (filters = {}) => {
    let query = 'SELECT * FROM files WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // Build dynamic query based on filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        if (key === 'semester' || key === 'year') {
          query += ` AND ${key} = ${paramIndex}`;
        } else {
          query += ` AND LOWER(${key}) LIKE LOWER(${paramIndex})`;
          value = `%${value}%`;
        }
        params.push(value);
        paramIndex++;
      }
    });

    query += ' ORDER BY uploaded_at DESC';

    try {
      const result = await db.query(query, params);
      return result.rows;
    } catch (error) {
      console.error('Database error in getAllFiles:', error);
      throw error;
    }
  },

  // Create a new file record
  createFile: async (fileData) => {
    const query = `
      INSERT INTO files (
        id, title, university, department, semester, subject, type, 
        year, file_size, uploaded_by, file_url, uploaded_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
      ) RETURNING *
    `;

    const values = [
      fileData.id,
      fileData.title,
      fileData.university,
      fileData.department,
      fileData.semester,
      fileData.subject,
      fileData.type,
      fileData.year,
      fileData.file_size,
      fileData.uploaded_by,
      fileData.file_url,
      fileData.uploaded_at
    ];

    try {
      const result = await db.query(query, values);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in createFile:', error);
      throw error;
    }
  },

  // Get a file by ID
  getFileById: async (id) => {
    const query = 'SELECT * FROM files WHERE id = $1';
    
    try {
      const result = await db.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in getFileById:', error);
      throw error;
    }
  },

  // Delete a file by ID
  deleteFile: async (id) => {
    const query = 'DELETE FROM files WHERE id = $1 RETURNING *';
    
    try {
      const result = await db.query(query, [id]);
      return result.rows[0];
    } catch (error) {
      console.error('Database error in deleteFile:', error);
      throw error;
    }
  }
};

module.exports = fileModel;