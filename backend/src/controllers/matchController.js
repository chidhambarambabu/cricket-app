const { pool } = require('../db/schema');

const getAllMatches = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM matches ORDER BY match_date DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getMatchById = async (req, res) => {
  const { id } = req.params;
  try {
    const match = await pool.query('SELECT * FROM matches WHERE id=$1', [id]);
    if (!match.rows.length) return res.status(404).json({ error: 'Match not found' });

    const teams = await pool.query('SELECT * FROM teams WHERE match_id=$1', [id]);

    const teamData = await Promise.all(teams.rows.map(async (team) => {
      const batting = await pool.query(`
        SELECT bs.*, p.name, p.role FROM batting_scorecards bs
        JOIN players p ON bs.player_id = p.id
        WHERE bs.match_id=$1 AND bs.team_id=$2
        ORDER BY bs.batting_order
      `, [id, team.id]);

      const bowling = await pool.query(`
        SELECT bw.*, p.name, p.role FROM bowling_scorecards bw
        JOIN players p ON bw.player_id = p.id
        WHERE bw.match_id=$1 AND bw.team_id=$2
        ORDER BY bw.wickets DESC
      `, [id, team.id]);

      const players = await pool.query(`
        SELECT tp.*, p.name, p.role FROM team_players tp
        JOIN players p ON tp.player_id = p.id
        WHERE tp.team_id=$1 ORDER BY tp.batting_order
      `, [team.id]);

      return { ...team, batting: batting.rows, bowling: bowling.rows, players: players.rows };
    }));

    const balls = await pool.query(`
      SELECT bb.*, b.name as batsman_name, bw.name as bowler_name
      FROM ball_by_ball bb
      LEFT JOIN players b ON bb.batsman_id = b.id
      LEFT JOIN players bw ON bb.bowler_id = bw.id
      WHERE bb.match_id=$1
      ORDER BY bb.over_number, bb.ball_number
    `, [id]);

    const news = await pool.query('SELECT * FROM news WHERE match_id=$1 ORDER BY created_at DESC', [id]);

    res.json({ ...match.rows[0], teams: teamData, balls: balls.rows, news: news.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createMatch = async (req, res) => {
  const { title, no_of_overs, location, ground, match_date } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO matches (title, no_of_overs, location, ground, match_date) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [title, no_of_overs, location, ground, match_date]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateMatch = async (req, res) => {
  const { id } = req.params;
  const { title, no_of_overs, location, ground, match_date, status, toss_winner, toss_decision } = req.body;
  try {
    const result = await pool.query(
      `UPDATE matches SET title=$1, no_of_overs=$2, location=$3, ground=$4,
       match_date=$5, status=$6, toss_winner=$7, toss_decision=$8 WHERE id=$9 RETURNING *`,
      [title, no_of_overs, location, ground, match_date, status, toss_winner, toss_decision, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const createTeam = async (req, res) => {
  const { match_id } = req.params;
  const { team_name, team_label, player_ids } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const team = await client.query(
      'INSERT INTO teams (match_id, team_name, team_label) VALUES ($1,$2,$3) RETURNING *',
      [match_id, team_name, team_label]
    );
    const teamId = team.rows[0].id;

    if (player_ids && player_ids.length) {
      for (let i = 0; i < player_ids.length; i++) {
        await client.query(
          'INSERT INTO team_players (team_id, player_id, batting_order) VALUES ($1,$2,$3)',
          [teamId, player_ids[i], i + 1]
        );
        await client.query(
          'INSERT INTO batting_scorecards (match_id, team_id, player_id, batting_order) VALUES ($1,$2,$3,$4)',
          [match_id, teamId, player_ids[i], i + 1]
        );
      }
    }
    await client.query('COMMIT');
    res.status(201).json(team.rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const updateToss = async (req, res) => {
  const { id } = req.params;
  const { toss_winner, toss_decision } = req.body;
  try {
    const result = await pool.query(
      'UPDATE matches SET toss_winner=$1, toss_decision=$2 WHERE id=$3 RETURNING *',
      [toss_winner, toss_decision, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { getAllMatches, getMatchById, createMatch, updateMatch, createTeam, updateToss };
