const { pool } = require('../db/schema');

// Add a ball delivery
const addBall = async (req, res) => {
  const { match_id } = req.params;
  const {
    team_id, batsman_id, bowler_id,
    runs, is_wicket, is_no_ball, is_bye, is_leg_bye,
    extra_runs, description, dismissal_type
  } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get current over/ball count
    const lastBall = await client.query(
      `SELECT over_number, ball_number FROM ball_by_ball
       WHERE match_id=$1 ORDER BY over_number DESC, ball_number DESC LIMIT 1`,
      [match_id]
    );

    let over_number = 1, ball_number = 1;
    if (lastBall.rows.length) {
      over_number = lastBall.rows[0].over_number;
      ball_number = lastBall.rows[0].ball_number + 1;
      // No ball and wides don't count as legitimate deliveries
      if (!is_no_ball && ball_number > 6) {
        over_number += 1;
        ball_number = 1;
      }
    }

    // Insert ball record
    await client.query(
      `INSERT INTO ball_by_ball
       (match_id, over_number, ball_number, batsman_id, bowler_id, runs, is_wicket, is_no_ball, is_bye, is_leg_bye, extra_runs, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [match_id, over_number, ball_number, batsman_id, bowler_id, runs, is_wicket, is_no_ball, is_bye, is_leg_bye, extra_runs || 0, description]
    );

    // Update batting scorecard (only if NOT bye/leg-bye)
    if (!is_bye && !is_leg_bye && !is_no_ball) {
      await client.query(
        `UPDATE batting_scorecards SET
          runs = runs + $1,
          balls = balls + 1,
          fours = fours + $2,
          sixes = sixes + $3
        WHERE match_id=$4 AND team_id=$5 AND player_id=$6`,
        [runs, runs === 4 ? 1 : 0, runs === 6 ? 1 : 0, match_id, team_id, batsman_id]
      );
    } else if (is_no_ball) {
      // No ball: count runs for batsman but not the ball
      await client.query(
        `UPDATE batting_scorecards SET runs = runs + $1
        WHERE match_id=$2 AND team_id=$3 AND player_id=$4`,
        [runs, match_id, team_id, batsman_id]
      );
    }

    // Update bowling scorecard (only count legal deliveries)
    if (!is_no_ball && !is_bye && !is_leg_bye) {
      const currentOvers = (ball_number === 6)
        ? `${over_number}.0`
        : `${over_number - 1}.${ball_number}`;
      await client.query(
        `UPDATE bowling_scorecards SET
          overs = $1,
          runs = runs + $2,
          wickets = wickets + $3
        WHERE match_id=$4 AND team_id=$5 AND player_id=$6`,
        [currentOvers, runs + (extra_runs || 0), is_wicket ? 1 : 0, match_id, team_id, bowler_id]
      );
    } else {
      // No ball: add runs but not the delivery
      await client.query(
        `UPDATE bowling_scorecards SET runs = runs + $1
        WHERE match_id=$2 AND team_id=$3 AND player_id=$4`,
        [runs + 1 + (extra_runs || 0), match_id, team_id, bowler_id]
      );
    }

    // Update team totals
    const extraTotal = (is_no_ball ? 1 : 0) + (extra_runs || 0);
    await client.query(
      `UPDATE teams SET
        total_runs = total_runs + $1,
        total_balls = total_balls + $2,
        total_wickets = total_wickets + $3,
        extras = extras + $4,
        no_balls = no_balls + $5,
        byes = byes + $6,
        leg_byes = leg_byes + $7
      WHERE id=$8`,
      [
        runs + extraTotal,
        is_no_ball ? 0 : 1,
        is_wicket ? 1 : 0,
        extraTotal + (is_bye ? runs : 0) + (is_leg_bye ? runs : 0),
        is_no_ball ? 1 : 0,
        is_bye ? runs : 0,
        is_leg_bye ? runs : 0,
        team_id
      ]
    );

    // Handle wicket
    if (is_wicket) {
      await client.query(
        `UPDATE batting_scorecards SET is_out=true, dismissal_type=$1, is_striker=false
        WHERE match_id=$2 AND team_id=$3 AND player_id=$4`,
        [dismissal_type || 'out', match_id, team_id, batsman_id]
      );
    }

    await client.query('COMMIT');
    res.json({ success: true, over: over_number, ball: ball_number });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const setStriker = async (req, res) => {
  const { match_id } = req.params;
  const { team_id, striker_id, non_striker_id } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE batting_scorecards SET is_striker=false, is_non_striker=false
       WHERE match_id=$1 AND team_id=$2`,
      [match_id, team_id]
    );
    if (striker_id) {
      await client.query(
        `UPDATE batting_scorecards SET is_striker=true WHERE match_id=$1 AND team_id=$2 AND player_id=$3`,
        [match_id, team_id, striker_id]
      );
    }
    if (non_striker_id) {
      await client.query(
        `UPDATE batting_scorecards SET is_non_striker=true WHERE match_id=$1 AND team_id=$2 AND player_id=$3`,
        [match_id, team_id, non_striker_id]
      );
    }
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const setCurrentBowler = async (req, res) => {
  const { match_id } = req.params;
  const { team_id, bowler_id } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE bowling_scorecards SET is_current_bowler=false WHERE match_id=$1 AND team_id=$2`,
      [match_id, team_id]
    );
    // Insert if not exists
    const exists = await client.query(
      `SELECT id FROM bowling_scorecards WHERE match_id=$1 AND team_id=$2 AND player_id=$3`,
      [match_id, team_id, bowler_id]
    );
    if (!exists.rows.length) {
      await client.query(
        `INSERT INTO bowling_scorecards (match_id, team_id, player_id, is_current_bowler) VALUES ($1,$2,$3,true)`,
        [match_id, team_id, bowler_id]
      );
    } else {
      await client.query(
        `UPDATE bowling_scorecards SET is_current_bowler=true WHERE match_id=$1 AND team_id=$2 AND player_id=$3`,
        [match_id, team_id, bowler_id]
      );
    }
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const swapBatsmen = async (req, res) => {
  const { match_id } = req.params;
  const { team_id } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const scorecards = await client.query(
      `SELECT player_id, is_striker, is_non_striker FROM batting_scorecards
       WHERE match_id=$1 AND team_id=$2 AND (is_striker=true OR is_non_striker=true)`,
      [match_id, team_id]
    );
    for (const row of scorecards.rows) {
      await client.query(
        `UPDATE batting_scorecards SET is_striker=$1, is_non_striker=$2
         WHERE match_id=$3 AND team_id=$4 AND player_id=$5`,
        [row.is_non_striker, row.is_striker, match_id, team_id, row.player_id]
      );
    }
    await client.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
};

const retireHurt = async (req, res) => {
  const { match_id } = req.params;
  const { team_id, player_id } = req.body;
  try {
    await pool.query(
      `UPDATE batting_scorecards SET is_retired_hurt=true, is_striker=false
       WHERE match_id=$1 AND team_id=$2 AND player_id=$3`,
      [match_id, team_id, player_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

module.exports = { addBall, setStriker, setCurrentBowler, swapBatsmen, retireHurt };
