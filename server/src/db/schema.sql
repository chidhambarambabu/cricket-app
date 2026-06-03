-- Cricket Live Score System Database Schema

-- Players
CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('Batsman', 'Bowler', 'Bat & Wk', 'Allrounder')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Matches
CREATE TABLE IF NOT EXISTS matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200),
  total_overs INT NOT NULL,
  location VARCHAR(200),
  ground VARCHAR(200),
  match_date TIMESTAMP NOT NULL,
  status VARCHAR(20) DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed')),
  toss_winner VARCHAR(100),
  toss_decision VARCHAR(10) CHECK (toss_decision IN ('Bat', 'Bowl')),
  result TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Teams
CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  side VARCHAR(10) NOT NULL CHECK (side IN ('A', 'B')),
  total_runs INT DEFAULT 0,
  total_wickets INT DEFAULT 0,
  total_overs_played DECIMAL(5,1) DEFAULT 0,
  extras INT DEFAULT 0,
  no_balls INT DEFAULT 0,
  byes INT DEFAULT 0,
  leg_byes INT DEFAULT 0,
  innings INT DEFAULT 1,
  batting_first BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Team Players (squad)
CREATE TABLE IF NOT EXISTS team_players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  batting_order INT,
  is_playing BOOLEAN DEFAULT TRUE
);

-- Batting Scorecards
CREATE TABLE IF NOT EXISTS batting_scorecards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  runs INT DEFAULT 0,
  balls INT DEFAULT 0,
  fours INT DEFAULT 0,
  sixes INT DEFAULT 0,
  strike_rate DECIMAL(6,2) DEFAULT 0,
  status VARCHAR(30) DEFAULT 'yet_to_bat' CHECK (status IN ('yet_to_bat', 'batting', 'out', 'not_out', 'retired_hurt')),
  dismissal_type VARCHAR(50),
  is_striker BOOLEAN DEFAULT FALSE,
  is_non_striker BOOLEAN DEFAULT FALSE,
  batting_position INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Bowling Scorecards
CREATE TABLE IF NOT EXISTS bowling_scorecards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  overs DECIMAL(5,1) DEFAULT 0,
  balls_bowled INT DEFAULT 0,
  maidens INT DEFAULT 0,
  runs_given INT DEFAULT 0,
  wickets INT DEFAULT 0,
  economy DECIMAL(5,2) DEFAULT 0,
  is_current_bowler BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Ball by Ball
CREATE TABLE IF NOT EXISTS ball_by_ball (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  team_id UUID REFERENCES teams(id) ON DELETE CASCADE,
  over_number INT NOT NULL,
  ball_number INT NOT NULL,
  batsman_id UUID REFERENCES players(id),
  bowler_id UUID REFERENCES players(id),
  runs INT DEFAULT 0,
  is_extra BOOLEAN DEFAULT FALSE,
  extra_type VARCHAR(20) CHECK (extra_type IN ('no_ball', 'wide', 'bye', 'leg_bye', NULL)),
  is_wicket BOOLEAN DEFAULT FALSE,
  wicket_type VARCHAR(50),
  commentary TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- News
CREATE TABLE IF NOT EXISTS news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id UUID REFERENCES matches(id) ON DELETE CASCADE,
  title VARCHAR(300) NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
