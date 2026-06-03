const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Get all players
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM players ORDER BY name ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create player
router.post('/', async (req, res) => {
  const { name, role } = req.body;
  if (!name || !role) return res.status(400).json({ error: 'name and role required' });
  try {
    const result = await pool.query(
      'INSERT INTO players (name, role) VALUES ($1, $2) RETURNING *',
      [name, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update player
router.put('/:id', async (req, res) => {
  const { name, role } = req.body;
  try {
    const result = await pool.query(
      'UPDATE players SET name=$1, role=$2 WHERE id=$3 RETURNING *',
      [name, role, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Player not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete player
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM players WHERE id=$1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
