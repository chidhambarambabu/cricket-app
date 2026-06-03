const express = require('express');
const router = express.Router();

const { getAllPlayers, createPlayer, updatePlayer, deletePlayer } = require('../controllers/playerController');
const { getAllMatches, getMatchById, createMatch, updateMatch, createTeam, updateToss } = require('../controllers/matchController');
const { addBall, setStriker, setCurrentBowler, swapBatsmen, retireHurt } = require('../controllers/scoreController');
const { getNews, createNews, deleteNews } = require('../controllers/newsController');

// Players
router.get('/players', getAllPlayers);
router.post('/players', createPlayer);
router.put('/players/:id', updatePlayer);
router.delete('/players/:id', deletePlayer);

// Matches
router.get('/matches', getAllMatches);
router.get('/matches/:id', getMatchById);
router.post('/matches', createMatch);
router.put('/matches/:id', updateMatch);
router.post('/matches/:match_id/teams', createTeam);
router.put('/matches/:id/toss', updateToss);

// Live Score
router.post('/matches/:match_id/ball', addBall);
router.post('/matches/:match_id/striker', setStriker);
router.post('/matches/:match_id/bowler', setCurrentBowler);
router.post('/matches/:match_id/swap', swapBatsmen);
router.post('/matches/:match_id/retire', retireHurt);

// News
router.get('/news', getNews);
router.post('/news', createNews);
router.delete('/news/:id', deleteNews);

module.exports = router;
