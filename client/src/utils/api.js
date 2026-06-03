import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({ baseURL: BASE });

export const playersAPI = {
  getAll: () => api.get('/players'),
  create: (data) => api.post('/players', data),
  update: (id, data) => api.put(`/players/${id}`, data),
  delete: (id) => api.delete(`/players/${id}`),
};

export const matchesAPI = {
  getAll: () => api.get('/matches'),
  getOne: (id) => api.get(`/matches/${id}`),
  create: (data) => api.post('/matches', data),
  update: (id, data) => api.put(`/matches/${id}`, data),
  updateToss: (id, data) => api.patch(`/matches/${id}/toss`, data),
  updateStatus: (id, data) => api.patch(`/matches/${id}/status`, data),
  delete: (id) => api.delete(`/matches/${id}`),
};

export const teamsAPI = {
  getByMatch: (matchId) => api.get(`/teams/match/${matchId}`),
  create: (data) => api.post('/teams', data),
  addPlayer: (teamId, data) => api.post(`/teams/${teamId}/players`, data),
  removePlayer: (teamId, playerId) => api.delete(`/teams/${teamId}/players/${playerId}`),
};

export const scoringAPI = {
  getState: (matchId) => api.get(`/scoring/${matchId}/state`),
  setBatsmen: (matchId, data) => api.post(`/scoring/${matchId}/set-batsmen`, data),
  setBowler: (matchId, data) => api.post(`/scoring/${matchId}/set-bowler`, data),
  deliver: (matchId, data) => api.post(`/scoring/${matchId}/deliver`, data),
  retireHurt: (matchId, data) => api.post(`/scoring/${matchId}/retire-hurt`, data),
  swapBatsmen: (matchId) => api.post(`/scoring/${matchId}/swap-batsmen`, {}),
  getBalls: (matchId) => api.get(`/scoring/${matchId}/balls`),
};

export const newsAPI = {
  getAll: (matchId) => api.get('/news', { params: matchId ? { match_id: matchId } : {} }),
  create: (data) => api.post('/news', data),
  update: (id, data) => api.put(`/news/${id}`, data),
  delete: (id) => api.delete(`/news/${id}`),
};

export default api;
