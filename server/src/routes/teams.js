const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Create team for a match
router.post('/', async (req, res) => {
  const { match_id, name, side, batting_first } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO teams (match_id, name, side, batting_first) VALUES ($1,$2,$3,$4) RETURNING *',
      [match_id, name, side, batting_first || false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get teams for a match
router.get('/match/:match_id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT t.*, 
        COALESCE(json_agg(
          json_build_object('id', p.id, 'name', p.name, 'role', p.role, 'batting_order', tp.batting_order)
        ) FILTER (WHERE p.id IS NOT NULL), '[]') as players
       FROM teams t
       LEFT JOIN team_players tp ON tp.team_id = t.id
       LEFT JOIN players p ON p.id = tp.player_id
       WHERE t.match_id=$1
       GROUP BY t.id ORDER BY t.side`,
      [req.params.match_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add player to team
router.post('/:team_id/players', async (req, res) => {
  const { player_id, batting_order } = req.body;
  try {
    // Check if player already in team
    const exists = await pool.query(
      'SELECT id FROM team_players WHERE team_id=$1 AND player_id=$2',
      [req.params.team_id, player_id]
    );
    if (exists.rows.length > 0) return res.status(400).json({ error: 'Player already in team' });

    const result = await pool.query(
      'INSERT INTO team_players (team_id, player_id, batting_order) VALUES ($1,$2,$3) RETURNING *',
      [req.params.team_id, player_id, batting_order || null]
    );

    // Create batting scorecard entry for the player
    const team = await pool.query('SELECT match_id FROM teams WHERE id=$1', [req.params.team_id]);
    if (team.rows[0]) {
      await pool.query(
        'INSERT INTO batting_scorecards (match_id, team_id, player_id, batting_position) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING',
        [team.rows[0].match_id, req.params.team_id, player_id, batting_order || 99]
      );
    }
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Remove player from team
router.delete('/:team_id/players/:player_id', async (req, res) => {
  try {
    await pool.query('DELETE FROM team_players WHERE team_id=$1 AND player_id=$2', [
      req.params.team_id, req.params.player_id
    ]);
    res.json({ message: 'Removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update team score directly
router.patch('/:id/score', async (req, res) => {
  const { total_runs, total_wickets, total_overs_played, extras, no_balls, byes, leg_byes } = req.body;
  try {
    const r = await pool.query(
      `UPDATE teams SET total_runs=$1, total_wickets=$2, total_overs_played=$3,
       extras=$4, no_balls=$5, byes=$6, leg_byes=$7 WHERE id=$8 RETURNING *`,
      [total_runs, total_wickets, total_overs_played, extras, no_balls, byes, leg_byes, req.params.id]
    );
    res.json(r.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
