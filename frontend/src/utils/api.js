import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || '';

const api = axios.create({
  baseURL: `${BASE}/api`,
});

// Inject role header
api.interceptors.request.use((config) => {
  const role = localStorage.getItem('cricket_role') || 'user';
  config.headers['x-role'] = role;
  return config;
});

export default api;
