const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// Get current scoring state for a match
router.get('/:match_id/state', async (req, res) => {
  try {
    const batting = await pool.query(
      `SELECT bs.*, p.name as player_name FROM batting_scorecards bs
       JOIN players p ON p.id = bs.player_id
       WHERE bs.match_id=$1 AND bs.status IN ('batting')
       ORDER BY bs.is_striker DESC`,
      [req.params.match_id]
    );
    const bowler = await pool.query(
      `SELECT bw.*, p.name as player_name FROM bowling_scorecards bw
       JOIN players p ON p.id = bw.player_id
       WHERE bw.match_id=$1 AND bw.is_current_bowler=true LIMIT 1`,
      [req.params.match_id]
    );
    const lastBalls = await pool.query(
      `SELECT bb.*, bp.name as batsman_name, bo.name as bowler_name
       FROM ball_by_ball bb
       LEFT JOIN players bp ON bp.id = bb.batsman_id
       LEFT JOIN players bo ON bo.id = bb.bowler_id
       WHERE bb.match_id=$1 ORDER BY bb.over_number DESC, bb.ball_number DESC LIMIT 12`,
      [req.params.match_id]
    );
    res.json({ batting: batting.rows, bowler: bowler.rows[0] || null, lastBalls: lastBalls.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Set striker / non-striker
router.post('/:match_id/set-batsmen', async (req, res) => {
  const { striker_id, non_striker_id, team_id } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Reset all batsmen flags in match
    await client.query(
      `UPDATE batting_scorecards SET is_striker=false, is_non_striker=false WHERE match_id=$1`,
      [req.params.match_id]
    );
    // Set striker
    await client.query(
      `UPDATE batting_scorecards SET is_striker=true, status='batting'
       WHERE match_id=$1 AND player_id=$2`,
      [req.params.match_id, striker_id]
    );
    // Set non-striker
    if (non_striker_id) {
      await client.query(
        `UPDATE batting_scorecards SET is_non_striker=true, status='batting'
         WHERE match_id=$1 AND player_id=$2`,
        [req.params.match_id, non_striker_id]
      );
    }
    await client.query('COMMIT');
    res.json({ message: 'Batsmen set' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Set current bowler
router.post('/:match_id/set-bowler', async (req, res) => {
  const { bowler_id, team_id } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE bowling_scorecards SET is_current_bowler=false WHERE match_id=$1',
      [req.params.match_id]
    );
    // Upsert bowling scorecard
    const existing = await client.query(
      'SELECT id FROM bowling_scorecards WHERE match_id=$1 AND player_id=$2 AND team_id=$3',
      [req.params.match_id, bowler_id, team_id]
    );
    if (existing.rows.length === 0) {
      await client.query(
        'INSERT INTO bowling_scorecards (match_id, team_id, player_id, is_current_bowler) VALUES ($1,$2,$3,true)',
        [req.params.match_id, team_id, bowler_id]
      );
    } else {
      await client.query(
        'UPDATE bowling_scorecards SET is_current_bowler=true WHERE match_id=$1 AND player_id=$2',
        [req.params.match_id, bowler_id]
      );
    }
    await client.query('COMMIT');
    res.json({ message: 'Bowler set' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Deliver a ball (core scoring action)
router.post('/:match_id/deliver', async (req, res) => {
  const { team_id, batsman_id, bowler_id, runs, extra_type, is_wicket, wicket_type } = req.body;
  const isExtra = !!extra_type;
  const isNoball = extra_type === 'no_ball';
  const isWide = extra_type === 'wide';
  const isBye = extra_type === 'bye';
  const isLegBye = extra_type === 'leg_bye';

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get current over/ball info
    const lastBall = await client.query(
      `SELECT over_number, ball_number FROM ball_by_ball 
       WHERE match_id=$1 AND team_id=$2 
       ORDER BY over_number DESC, ball_number DESC LIMIT 1`,
      [req.params.match_id, team_id]
    );

    let overNumber = 1, ballNumber = 0;
    if (lastBall.rows.length > 0) {
      overNumber = lastBall.rows[0].over_number;
      ballNumber = lastBall.rows[0].ball_number;
    }

    // Only advance ball count for legal deliveries
    const isLegalBall = !isNoball && !isWide;
    if (isLegalBall) {
      ballNumber++;
      if (ballNumber > 6) { ballNumber = 1; overNumber++; }
    } else {
      // Extra ball — same over, add 0.0 suffix
      ballNumber = ballNumber + 0; // don't advance
    }

    // Build commentary
    let commentary = `${runs} run${runs !== 1 ? 's' : ''}`;
    if (extra_type) commentary += ` (${extra_type.replace('_', ' ')})`;
    if (is_wicket) commentary += ` WICKET! ${wicket_type || ''}`;

    // Insert ball
    await client.query(
      `INSERT INTO ball_by_ball 
       (match_id, team_id, over_number, ball_number, batsman_id, bowler_id, runs, is_extra, extra_type, is_wicket, wicket_type, commentary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [req.params.match_id, team_id, overNumber, ballNumber, batsman_id, bowler_id,
        runs, isExtra, extra_type || null, !!is_wicket, wicket_type || null, commentary]
    );

    // Update team score
    const teamScore = await client.query('SELECT * FROM teams WHERE id=$1', [team_id]);
    const t = teamScore.rows[0];
    let newRuns = t.total_runs + runs;
    let newWickets = t.total_wickets + (is_wicket ? 1 : 0);
    let newNoBalls = t.no_balls + (isNoball ? 1 : 0);
    let newByes = t.byes + (isBye ? runs : 0);
    let newLegByes = t.leg_byes + (isLegBye ? runs : 0);
    let newExtras = t.extras + (isExtra ? (isNoball ? 1 + runs : runs) : 0) + (isWide ? 1 + runs : 0);

    // Recalc overs
    const ballsQuery = await client.query(
      `SELECT COUNT(*) FROM ball_by_ball WHERE match_id=$1 AND team_id=$2 AND (is_extra=false OR extra_type NOT IN ('no_ball','wide'))`,
      [req.params.match_id, team_id]
    );
    const legalBalls = parseInt(ballsQuery.rows[0].count);
    const oversPlayed = Math.floor(legalBalls / 6) + (legalBalls % 6) / 10;

    await client.query(
      `UPDATE teams SET total_runs=$1, total_wickets=$2, total_overs_played=$3,
       no_balls=$4, byes=$5, leg_byes=$6, extras=$7 WHERE id=$8`,
      [newRuns, newWickets, oversPlayed, newNoBalls, newByes, newLegByes, newExtras, team_id]
    );

    // Update batsman scorecard (only for legal + non-wide deliveries)
    if (!isWide) {
      const battingRuns = (isBye || isLegBye) ? 0 : runs;
      const fours = battingRuns === 4 ? 1 : 0;
      const sixes = battingRuns === 6 ? 1 : 0;
      const bs = await client.query(
        'SELECT * FROM batting_scorecards WHERE match_id=$1 AND player_id=$2',
        [req.params.match_id, batsman_id]
      );
      if (bs.rows.length > 0) {
        const b = bs.rows[0];
        const newBalls = isLegalBall ? b.balls + 1 : b.balls;
        const newRuns2 = b.runs + battingRuns;
        const sr = newBalls > 0 ? ((newRuns2 / newBalls) * 100).toFixed(2) : 0;
        await client.query(
          `UPDATE batting_scorecards SET runs=$1, balls=$2, fours=$3, sixes=$4, strike_rate=$5,
           status=$6, dismissal_type=$7 WHERE match_id=$8 AND player_id=$9`,
          [newRuns2, newBalls, b.fours + fours, b.sixes + sixes, sr,
           is_wicket ? 'out' : 'batting',
           is_wicket ? (wicket_type || 'out') : null,
           req.params.match_id, batsman_id]
        );
      }
    }

    // Update bowler scorecard
    const bw = await client.query(
      'SELECT * FROM bowling_scorecards WHERE match_id=$1 AND player_id=$2 AND is_current_bowler=true',
      [req.params.match_id, bowler_id]
    );
    if (bw.rows.length > 0) {
      const b = bw.rows[0];
      const newBallsBowled = isLegalBall ? b.balls_bowled + 1 : b.balls_bowled;
      const newRunsGiven = b.runs_given + runs + (isNoball ? 1 : 0) + (isWide ? 1 : 0);
      const newWickets = b.wickets + (is_wicket && !isBye && !isLegBye ? 1 : 0);
      const newOvers = Math.floor(newBallsBowled / 6) + (newBallsBowled % 6) / 10;
      const fullOvers = newBallsBowled / 6;
      const er = fullOvers > 0 ? (newRunsGiven / fullOvers).toFixed(2) : 0;

      // Check maiden: if completed an over with 0 runs
      let newMaidens = b.maidens;
      if (isLegalBall && newBallsBowled % 6 === 0) {
        // Check if this over had 0 runs
        const overRuns = await client.query(
          `SELECT SUM(runs) as total FROM ball_by_ball 
           WHERE match_id=$1 AND bowler_id=$2 AND over_number=$3`,
          [req.params.match_id, bowler_id, overNumber]
        );
        if (parseInt(overRuns.rows[0].total) === 0) newMaidens++;
      }

      await client.query(
        `UPDATE bowling_scorecards SET overs=$1, balls_bowled=$2, maidens=$3,
         runs_given=$4, wickets=$5, economy=$6 WHERE match_id=$7 AND player_id=$8`,
        [newOvers, newBallsBowled, newMaidens, newRunsGiven, newWickets, er,
         req.params.match_id, bowler_id]
      );
    }

    // Auto swap striker on odd runs
    if (!is_wicket && runs % 2 !== 0 && isLegalBall) {
      await client.query(
        `UPDATE batting_scorecards SET is_striker = NOT is_striker, is_non_striker = NOT is_non_striker
         WHERE match_id=$1 AND status='batting'`,
        [req.params.match_id]
      );
    }

    await client.query('COMMIT');

    // Return updated state
    const updatedTeam = await pool.query('SELECT * FROM teams WHERE id=$1', [team_id]);
    res.json({ message: 'Ball recorded', team: updatedTeam.rows[0], commentary });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// Retire hurt
router.post('/:match_id/retire-hurt', async (req, res) => {
  const { player_id } = req.body;
  try {
    await pool.query(
      `UPDATE batting_scorecards SET status='retired_hurt', is_striker=false, is_non_striker=false
       WHERE match_id=$1 AND player_id=$2`,
      [req.params.match_id, player_id]
    );
    res.json({ message: 'Marked as retired hurt' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Swap batsmen manually
router.post('/:match_id/swap-batsmen', async (req, res) => {
  try {
    await pool.query(
      `UPDATE batting_scorecards SET is_striker = NOT is_striker, is_non_striker = NOT is_non_striker
       WHERE match_id=$1 AND status='batting'`,
      [req.params.match_id]
    );
    res.json({ message: 'Swapped' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get ball by ball for a match
router.get('/:match_id/balls', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT bb.*, bp.name as batsman_name, bo.name as bowler_name
       FROM ball_by_ball bb
       LEFT JOIN players bp ON bp.id = bb.batsman_id
       LEFT JOIN players bo ON bo.id = bb.bowler_id
       WHERE bb.match_id=$1 ORDER BY bb.over_number ASC, bb.ball_number ASC`,
      [req.params.match_id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
