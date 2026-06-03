const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Get all matches
router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM matches ORDER BY match_date DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single match with full details
router.get('/:id', async (req, res) => {
  try {
    const match = await pool.query('SELECT * FROM matches WHERE id=$1', [req.params.id]);
    if (match.rows.length === 0) return res.status(404).json({ error: 'Match not found' });

    const teams = await pool.query(
      `SELECT t.*, 
        json_agg(json_build_object('id', p.id, 'name', p.name, 'role', p.role, 'batting_order', tp.batting_order)) as players
       FROM teams t
       LEFT JOIN team_players tp ON tp.team_id = t.id
       LEFT JOIN players p ON p.id = tp.player_id
       WHERE t.match_id=$1
       GROUP BY t.id`,
      [req.params.id]
    );

    const batting = await pool.query(
      `SELECT bs.*, p.name as player_name, p.role 
       FROM batting_scorecards bs 
       JOIN players p ON p.id = bs.player_id 
       WHERE bs.match_id=$1 ORDER BY bs.batting_position ASC`,
      [req.params.id]
    );

    const bowling = await pool.query(
      `SELECT bw.*, p.name as player_name, p.role 
       FROM bowling_scorecards bw 
       JOIN players p ON p.id = bw.player_id 
       WHERE bw.match_id=$1 ORDER BY bw.overs DESC`,
      [req.params.id]
    );

    const news = await pool.query(
      'SELECT * FROM news WHERE match_id=$1 ORDER BY created_at DESC',
      [req.params.id]
    );

    res.json({
      match: match.rows[0],
      teams: teams.rows,
      batting: batting.rows,
      bowling: bowling.rows,
      news: news.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create match
router.post('/', async (req, res) => {
  const { title, total_overs, location, ground, match_date } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO matches (title, total_overs, location, ground, match_date) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [title, total_overs, location, ground, match_date]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update match (status, toss, result)
router.put('/:id', async (req, res) => {
  const { title, total_overs, location, ground, match_date, status, toss_winner, toss_decision, result } = req.body;
  try {
    const r = await pool.query(
      `UPDATE matches SET title=$1, total_overs=$2, location=$3, ground=$4, match_date=$5,
       status=$6, toss_winner=$7, toss_decision=$8, result=$9 WHERE id=$10 RETURNING *`,
      [title, total_overs, location, ground, match_date, status, toss_winner, toss_decision, result, req.params.id]
    );
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update toss only
router.patch('/:id/toss', async (req, res) => {
  const { toss_winner, toss_decision } = req.body;
  try {
    const r = await pool.query(
      'UPDATE matches SET toss_winner=$1, toss_decision=$2 WHERE id=$3 RETURNING *',
      [toss_winner, toss_decision, req.params.id]
    );
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update match status
router.patch('/:id/status', async (req, res) => {
  const { status, result } = req.body;
  try {
    const r = await pool.query(
      'UPDATE matches SET status=$1, result=$2 WHERE id=$3 RETURNING *',
      [status, result || null, req.params.id]
    );
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete match
router.delete('/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM matches WHERE id=$1', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
