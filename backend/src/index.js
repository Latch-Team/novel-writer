import 'dotenv/config';
import express from 'express';
import apiV1Router from './routes/api/v1/index.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '5mb' }));

app.use('/api/v1', apiV1Router);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Novel Writer server running on port ${PORT}`);
});

