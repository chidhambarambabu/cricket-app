const { pool } = require('../db/schema');

const getAllPlayers = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM players ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createPlayer = async (req, res) => {
  const { name, role } = req.body;
  if (!name || !role) return res.status(400).json({ error: 'name and role are required' });
  try {
    const result = await pool.query(
      'INSERT INTO players (name, role) VALUES ($1, $2) RETURNING *',
      [name, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updatePlayer = async (req, res) => {
  const { id } = req.params;
  const { name, role } = req.body;
  try {
    const result = await pool.query(
      'UPDATE players SET name=$1, role=$2 WHERE id=$3 RETURNING *',
      [name, role, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Player not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deletePlayer = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM players WHERE id=$1', [id]);
    res.json({ message: 'Player deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getAllPlayers, createPlayer, updatePlayer, deletePlayer };
