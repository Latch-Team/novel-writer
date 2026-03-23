import 'dotenv/config';
import express from 'express';
import apiV1Router from './routes/api/v1/index.js';

const app = express();
const PORT = process.env.PORT || 3333;

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && new URL(origin).hostname === 'localhost') {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json({ limit: '5mb' }));

app.use('/api/v1', apiV1Router);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Novel Writer server running on port ${PORT}`);
});

