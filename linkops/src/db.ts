import { Pool } from 'pg';

// Reads DATABASE_URL — but .env sets DB_URL (Bug #1: name mismatch)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export async function initDb() {
  // This will throw ECONNREFUSED when DATABASE_URL is undefined
  // because pg falls back to default localhost:5432 with no database
  await pool.query(`
    CREATE TABLE IF NOT EXISTS links (
      id SERIAL PRIMARY KEY,
      code VARCHAR(20) UNIQUE NOT NULL,
      long_url TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS analytics (
      id SERIAL PRIMARY KEY,
      link_id INT NOT NULL REFERENCES links(id) ON DELETE CASCADE,
      timestamp_bucket VARCHAR(20) NOT NULL,
      count INT NOT NULL DEFAULT 1,
      last_accessed_at TIMESTAMPTZ DEFAULT NOW(),
      CONSTRAINT analytics_link_id_bucket_unique UNIQUE (link_id, timestamp_bucket)
    );
  `);

  // Seed 25 links for pagination testing
  const { rows } = await pool.query('SELECT COUNT(*) FROM links');
  if (parseInt(rows[0].count) === 0) {
    for (let i = 1; i <= 25; i++) {
      await pool.query(
        'INSERT INTO links (code, long_url) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [`code${String(i).padStart(3, '0')}`, `https://example.com/page${i}`],
      );
    }
    console.log('Seeded 25 test links');
  }
}

export default pool;
