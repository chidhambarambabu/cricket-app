require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createTables } = require('./db/schema');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'x-role']
}));
app.use(express.json());

// Simple role middleware (mock auth)
app.use((req, res, next) => {
  req.role = req.headers['x-role'] || 'user';
  next();
});

app.use('/api', routes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const start = async () => {
  await createTables();
  app.listen(PORT, () => console.log(`🏏 Cricket API running on port ${PORT}`));
};

start().catch(console.error);
