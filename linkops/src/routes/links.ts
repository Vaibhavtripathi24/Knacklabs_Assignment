import { Router } from 'express';
import pool from '../db';
import { randomBytes } from 'crypto';

const router = Router();

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function generateCode(length = 7): string {
  const bytes = randomBytes(length);
  return Array.from(bytes)
    .map((b) => CHARS[b % CHARS.length])
    .join('');
}

router.post('/', async (req, res) => {
  const { url, long_url } = req.body;
  const destination = long_url || url;

  if (!destination) {
    return res.status(400).json({ error: 'url or long_url is required' });
  }

  const code = generateCode();

  try {
    const { rows } = await pool.query(
      'INSERT INTO links (code, long_url) VALUES ($1, $2) RETURNING *',
      [code, destination],
    );
    const link = rows[0];
    return res.status(201).json({
      id: link.id,
      code: link.code,
      short_url: `http://localhost:3000/${link.code}`,
      long_url: link.long_url,
      created_at: link.created_at,
    });
  } catch {
    return res.status(500).json({ error: 'Failed to create link' });
  }
});

export default router;
