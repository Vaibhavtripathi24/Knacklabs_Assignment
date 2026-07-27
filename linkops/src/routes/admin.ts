import { Router } from 'express';
import pool from '../db';

const router = Router();

router.get('/links', async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);

  // Correct offset formula: page 1 → 0, page 2 → 10, page 3 → 20
  const offset = (page - 1) * limit;

  const { rows } = await pool.query(
    'SELECT id, code, long_url, created_at FROM links ORDER BY id ASC LIMIT $1 OFFSET $2',
    [limit, offset],
  );

  const { rows: countRows } = await pool.query('SELECT COUNT(*) FROM links');
  const total = parseInt(countRows[0].count);

  res.json({
    data: rows,
    page,
    limit,
    total,
    debug_offset: offset, // visible for debugging
  });
});

router.delete('/links/:id', async (req, res) => {
  const { id } = req.params;
  await pool.query('DELETE FROM links WHERE id = $1', [id]);
  res.json({ deleted: true });
});

export default router;
