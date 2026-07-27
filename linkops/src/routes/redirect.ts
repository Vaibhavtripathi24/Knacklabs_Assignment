import { Router } from 'express';
import pool from '../db';

const router = Router();

router.get('/:code', async (req, res) => {
  const { code } = req.params;

  try {
    const { rows } = await pool.query(
      'SELECT id, long_url FROM links WHERE code = $1',
      [code],
    );

    if (!rows[0]) {
      return res.status(404).json({ error: 'Link not found' });
    }

    const link = rows[0];
    const bucket = new Date().toISOString().substring(0, 13); // 'YYYY-MM-DDTHH'

    // Fixed: Single Atomic Upsert with GREATEST() for timestamp stability
    await pool.query(
      `INSERT INTO analytics (link_id, timestamp_bucket, count, last_accessed_at)
       VALUES ($1, $2, 1, NOW())
       ON CONFLICT (link_id, timestamp_bucket)
       DO UPDATE SET
         count = analytics.count + 1,
         last_accessed_at = GREATEST(analytics.last_accessed_at, EXCLUDED.last_accessed_at)`,
      [link.id, bucket],
    );

    return res.redirect(302, link.long_url);
  } catch (err: any) {
    console.error('Redirect error:', err.message);
    return res.status(500).json({ error: 'Internal error' });
  }
});

export default router;
