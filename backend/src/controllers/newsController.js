const { pool } = require('../db/schema');

const getNews = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT n.*, m.title as match_title FROM news n
       LEFT JOIN matches m ON n.match_id = m.id
       ORDER BY n.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createNews = async (req, res) => {
  const { match_id, title, content } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO news (match_id, title, content) VALUES ($1,$2,$3) RETURNING *',
      [match_id, title, content]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deleteNews = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM news WHERE id=$1', [id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getNews, createNews, deleteNews };
