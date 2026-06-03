const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

const createTables = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS players (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(100) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('Batsman','Bowler','Allrounder','Bat & Wk')),
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS matches (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        title VARCHAR(200),
        no_of_overs INT NOT NULL,
        location VARCHAR(200),
        ground VARCHAR(200),
        match_date TIMESTAMP NOT NULL,
        status VARCHAR(20) DEFAULT 'upcoming' CHECK (status IN ('upcoming','live','completed')),
        toss_winner VARCHAR(100),
        toss_decision VARCHAR(10) CHECK (toss_decision IN ('bat','bowl')),
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS teams (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
        team_name VARCHAR(100) NOT NULL,
        team_label VARCHAR(2) NOT NULL CHECK (team_label IN ('A','B')),
        total_runs INT DEFAULT 0,
        total_wickets INT DEFAULT 0,
        total_balls INT DEFAULT 0,
        extras INT DEFAULT 0,
        no_balls INT DEFAULT 0,
        byes INT DEFAULT 0,
        leg_byes INT DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS team_players (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
        player_id UUID REFERENCES players(id) ON DELETE CASCADE,
        batting_order INT,
        is_playing BOOLEAN DEFAULT true
      );

      CREATE TABLE IF NOT EXISTS batting_scorecards (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
        team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
        player_id UUID REFERENCES players(id) ON DELETE CASCADE,
        runs INT DEFAULT 0,
        balls INT DEFAULT 0,
        fours INT DEFAULT 0,
        sixes INT DEFAULT 0,
        is_striker BOOLEAN DEFAULT false,
        is_non_striker BOOLEAN DEFAULT false,
        dismissal_type VARCHAR(30),
        is_out BOOLEAN DEFAULT false,
        is_retired_hurt BOOLEAN DEFAULT false,
        batting_order INT DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS bowling_scorecards (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
        team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
        player_id UUID REFERENCES players(id) ON DELETE CASCADE,
        overs DECIMAL(4,1) DEFAULT 0,
        maidens INT DEFAULT 0,
        runs INT DEFAULT 0,
        wickets INT DEFAULT 0,
        is_current_bowler BOOLEAN DEFAULT false
      );

      CREATE TABLE IF NOT EXISTS ball_by_ball (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
        over_number INT NOT NULL,
        ball_number INT NOT NULL,
        batsman_id UUID REFERENCES players(id),
        bowler_id UUID REFERENCES players(id),
        runs INT DEFAULT 0,
        is_wicket BOOLEAN DEFAULT false,
        is_no_ball BOOLEAN DEFAULT false,
        is_bye BOOLEAN DEFAULT false,
        is_leg_bye BOOLEAN DEFAULT false,
        extra_runs INT DEFAULT 0,
        description VARCHAR(200),
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS news (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
        title VARCHAR(300) NOT NULL,
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    console.log('✅ Tables created/verified');
  } finally {
    client.release();
  }
};

module.exports = { pool, createTables };
