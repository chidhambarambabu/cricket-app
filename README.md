# 🏏 CricketLive – Live Score & Match Management System

A full-stack cricket scoring application built with **React + Node.js/Express + PostgreSQL**.

---

## Project Structure

```
cricket-app/
├── backend/              # Node.js/Express API
│   ├── src/
│   │   ├── index.js      # Server entry point
│   │   ├── db/schema.js  # PostgreSQL schema + connection
│   │   ├── routes/       # API routes
│   │   └── controllers/  # Business logic
│   └── package.json
├── frontend/             # React app
│   ├── src/
│   │   ├── pages/        # All pages
│   │   ├── components/   # Navbar etc.
│   │   ├── context/      # Auth context
│   │   └── utils/api.js  # Axios instance
│   └── package.json
└── render.yaml           # Render deployment config
```

---

## Local Development

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your local PostgreSQL credentials
npm install
npm run dev
# API runs at http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm start
# App runs at http://localhost:3000
```

---

## Deploy to Render

### Option A – Blueprint (Recommended)

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → **New** → **Blueprint**
3. Connect your GitHub repo
4. Render reads `render.yaml` and creates:
   - PostgreSQL database (`cricket-db`)
   - Backend web service (`cricket-api`)
   - Frontend static site (`cricket-frontend`)
5. Click **Apply** – done!

### Option B – Manual

#### Database
1. Render Dashboard → **New** → **PostgreSQL**
2. Name: `cricket-db`, Plan: Free → Create

#### Backend
1. **New** → **Web Service** → connect repo
2. Root Directory: `backend`
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Add env var: `DATABASE_URL` = (paste Internal Database URL from step 1)
6. Add env var: `NODE_ENV` = `production`

#### Frontend
1. **New** → **Static Site** → connect repo
2. Root Directory: `frontend`
3. Build Command: `npm install && npm run build`
4. Publish Directory: `build`
5. Add env var: `REACT_APP_API_URL` = (your backend URL, e.g. `https://cricket-api.onrender.com`)
6. Rewrite Rule: `/*` → `/index.html`

---

## API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/players` | List all players |
| POST | `/api/players` | Create player |
| GET | `/api/matches` | List all matches |
| GET | `/api/matches/:id` | Full match detail |
| POST | `/api/matches` | Create match |
| PUT | `/api/matches/:id` | Update match |
| POST | `/api/matches/:id/teams` | Create team |
| PUT | `/api/matches/:id/toss` | Set toss result |
| POST | `/api/matches/:id/ball` | Record a ball |
| POST | `/api/matches/:id/striker` | Set striker/non-striker |
| POST | `/api/matches/:id/bowler` | Set current bowler |
| POST | `/api/matches/:id/swap` | Swap batsmen |
| POST | `/api/matches/:id/retire` | Retire hurt |
| GET | `/api/news` | Get all news |
| POST | `/api/news` | Post news |

---

## Features

### Admin
- ✅ Create & manage players (Batsman, Bowler, Allrounder, Bat & Wk)
- ✅ Create matches (overs, location, ground, date/time)
- ✅ Create Team A & Team B with player selection
- ✅ Set toss result (winner + bat/bowl decision)
- ✅ Ball-by-ball score entry
- ✅ No Ball, Bye, Leg Bye, Wicket support
- ✅ Extras tracked separately (don't count to batsman/bowler)
- ✅ Dismiss batsman with dismissal type
- ✅ Retire Hurt
- ✅ Swap batsmen
- ✅ Set striker, non-striker, current bowler
- ✅ Post/delete match news

### User
- ✅ View all matches (upcoming/live/completed)
- ✅ Live batting scorecard (runs, balls, 4s, 6s, SR)
- ✅ Live bowling scorecard (overs, maidens, runs, wickets, ER)
- ✅ Ball-by-ball commentary
- ✅ Match news feed
- ✅ Auto-refresh every 10s on live matches
