const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();

app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_, __, callback) => callback(null, uploadDir),
  filename: (_, file, callback) => {
    const safeName = file.originalname.replace(/\s+/g, '_');
    callback(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }
});

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

async function ensureEmailDuplicatesAllowed() {
  const [indexes] = await pool.query('SHOW INDEX FROM members');
  const uniqueEmailIndexes = indexes.filter((index) => {
    const columnName = index.Column_name || index.COLUMN_NAME;
    const nonUnique = Number(index.Non_unique ?? index.NON_UNIQUE ?? 1);
    const keyName = index.Key_name || index.KEY_NAME;

    return columnName === 'email' && nonUnique === 0 && keyName !== 'PRIMARY';
  });

  const uniqueKeyNames = [...new Set(uniqueEmailIndexes.map((index) => index.Key_name || index.KEY_NAME))];

  for (const keyName of uniqueKeyNames) {
    await pool.query(`ALTER TABLE members DROP INDEX \`${keyName}\``);
    console.log(`Dropped unique index on email: ${keyName}`);
  }
}

app.get('/api/health', async (_, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected' });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.post('/api/members', upload.single('photo'), async (req, res) => {
  try {
    const body = req.body;
    const photoPath = req.file ? `/uploads/${req.file.filename}` : null;

    if (!photoPath) {
      return res.status(400).json({ message: 'Photo is required' });
    }

    const industries = Array.isArray(body.industries)
      ? body.industries
      : JSON.parse(body.industries || '[]');

    const interests = Array.isArray(body.interests)
      ? body.interests
      : JSON.parse(body.interests || '[]');

    const query = `
      INSERT INTO members
      (
        name,
        ekda,
        email,
        whatsapp,
        dob,
        company_name,
        industries,
        business_profile,
        working_since,
        photo_path,
        interests,
        linkedin_url,
        website_url
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      body.name,
      body.ekda,
      body.email,
      body.whatsapp,
      body.dob,
      body.company_name,
      JSON.stringify(industries),
      body.business_profile,
      body.working_since,
      photoPath,
      JSON.stringify(interests),
      body.linkedin_url || null,
      body.website_url || null
    ];

    const [result] = await pool.execute(query, values);
    return res.status(201).json({ id: result.insertId, message: 'Member saved successfully' });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to save member', error: error.message });
  }
});

const PORT = Number(process.env.PORT || 5000);
ensureEmailDuplicatesAllowed()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Backend running on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed while preparing database indexes:', error.message);
    process.exit(1);
  });
