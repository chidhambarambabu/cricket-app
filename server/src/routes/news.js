const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Get all news (optionally filtered by match)
router.get('/', async (req, res) => {
  try {
    const { match_id } = req.query;
    let query = `SELECT n.*, m.title as match_title FROM news n LEFT JOIN matches m ON m.id = n.match_id`;
    const params = [];
    if (match_id) {
      query += ` WHERE n.match_id=$1`;
      params.push(match_id);
    }
    query += ` ORDER BY n.created_at DESC`;
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create news
router.post('/', async (req, res) => {
  const { match_id, title, content } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO news (match_id, title, content) VALUES ($1,$2,$3) RETURNING *',
      [match_id || null, title, content]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update news
router.put('/:id', async (req, res) => {
  const { title, content } = req.body;
  try {
    const result = await pool.query(
      'UPDATE news SET title=$1, content=$2 WHERE id=$3 RETURNING *',
      [title, content, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete news
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM news WHERE id=$1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
