const { Pool } = require('pg');

// Database configuration
const isDevelopment = process.env.NODE_ENV !== 'production';
const useSQLite = process.env.USE_SQLITE === 'true' || isDevelopment;

let db;

if (useSQLite) {
  // SQLite configuration for development/demo
  const sqlite3 = require('sqlite3').verbose();
  db = new sqlite3.Database('./database.sqlite');
  
  // Promisify SQLite methods for async/await
  db.query = function(sql, params = []) {
    return new Promise((resolve, reject) => {
      // Use .all for SELECT queries to get rows
      if (sql.trim().toUpperCase().startsWith('SELECT')) {
        this.all(sql, params, (err, rows) => {
          if (err) reject(err);
          else resolve({ rows });
        });
      } else {
        // Use .run for INSERT, UPDATE, DELETE to get info about the operation
        this.run(sql, params, function(err) {
          if (err) reject(err);
          // Return lastID for inserts and changes for updates/deletes
          else resolve({ rows: [{ id: this.lastID, changes: this.changes }] });
        });
      }
    });
  };
} else {
  // PostgreSQL configuration for production
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });
}

// Initialize database tables
const initializeDatabase = async () => {
  const createTableSQL = `
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY,
      university VARCHAR(255) NOT NULL,
      department VARCHAR(255) NOT NULL,
      semester INTEGER NOT NULL,
      subject VARCHAR(255) NOT NULL,
      type TEXT CHECK(type IN ('Notes', 'Past Paper')) NOT NULL,
      year INTEGER NOT NULL,
      title VARCHAR(255) NOT NULL,
      file_size VARCHAR(50) NOT NULL,
      uploaded_by VARCHAR(255) NOT NULL,
      uploaded_at TIMESTAMP NOT NULL,
      file_url TEXT NOT NULL
    )
  `;

  try {
    await db.query(createTableSQL);
    console.log('Database tables initialized successfully');
    
    // Seed with sample data if the database is empty
    await seedDatabase();
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
};

// Seed database with sample data
const seedDatabase = async () => {
  try {
    const countResult = await db.query('SELECT COUNT(*) as count FROM files');
    // FIX: Correctly access the count using the 'count' alias for both SQLite and PostgreSQL
    const count = countResult.rows[0].count;
    
    if (count > 0) {
      console.log('Database already contains data, skipping seed');
      return;
    }

    console.log('Seeding database with sample data...');
    
    const sampleFiles = [
      {
        id: '550e8400-e29b-41d4-a716-446655440001',
        title: 'Data Structures and Algorithms Notes',
        university: 'MIT',
        department: 'Computer Science',
        semester: 3,
        subject: 'Data Structures',
        type: 'Notes',
        year: 2024,
        file_size: '2.5 MB',
        uploaded_by: 'John Doe',
        file_url: 'https://example.com/files/dsa-notes.pdf',
        uploaded_at: new Date('2024-01-15').toISOString()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440002',
        title: 'Calculus Final Exam 2023',
        university: 'Stanford',
        department: 'Mathematics',
        semester: 2,
        subject: 'Calculus',
        type: 'Past Paper',
        year: 2023,
        file_size: '1.8 MB',
        uploaded_by: 'Jane Smith',
        file_url: 'https://example.com/files/calculus-exam.pdf',
        uploaded_at: new Date('2024-01-10').toISOString()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440003',
        title: 'Physics Mechanics Lecture Notes',
        university: 'Harvard',
        department: 'Physics',
        semester: 4,
        subject: 'Physics',
        type: 'Notes',
        year: 2024,
        file_size: '3.1 MB',
        uploaded_by: 'Mike Johnson',
        file_url: 'https://example.com/files/physics-mechanics.pdf',
        uploaded_at: new Date('2024-01-08').toISOString()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440004',
        title: 'Organic Chemistry Past Paper 2023',
        university: 'Oxford',
        department: 'Chemistry',
        semester: 5,
        subject: 'Chemistry',
        type: 'Past Paper',
        year: 2023,
        file_size: '2.2 MB',
        uploaded_by: 'Sarah Wilson',
        file_url: 'https://example.com/files/organic-chem-exam.pdf',
        uploaded_at: new Date('2024-01-05').toISOString()
      },
      {
        id: '550e8400-e29b-41d4-a716-446655440005',
        title: 'Algorithms Study Guide',
        university: 'Cambridge',
        department: 'Computer Science',
        semester: 6,
        subject: 'Algorithms',
        type: 'Notes',
        year: 2024,
        file_size: '4.7 MB',
        uploaded_by: 'Alex Brown',
        file_url: 'https://example.com/files/algorithms-guide.pdf',
        uploaded_at: new Date('2024-01-03').toISOString()
      }
    ];

    const columns = 'id, title, university, department, semester, subject, type, year, file_size, uploaded_by, file_url, uploaded_at';
    
    // FIX: Use different placeholders for SQLite ('?') and PostgreSQL ('$1', '$2', ...)
    const placeholders = useSQLite 
      ? `(${'?'.repeat(12).split('').join(',')})`
      : `(${Array.from({length: 12}, (_, i) => `$${i + 1}`).join(',')})`;
      
    const insertSQL = `INSERT INTO files (${columns}) VALUES ${placeholders}`;

    for (const file of sampleFiles) {
      const values = [
        file.id, file.title, file.university, file.department,
        file.semester, file.subject, file.type, file.year,
        file.file_size, file.uploaded_by, file.file_url, file.uploaded_at
      ];
      await db.query(insertSQL, values);
    }
    
    console.log('Database seeded with sample data successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
};

module.exports = {
  query: (text, params) => db.query(text, params),
  initializeDatabase,
  db
};