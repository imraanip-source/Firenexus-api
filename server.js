/**
 * FIREneXus API Stub — Node/Express
 * Endpoints: POST /auth/prepare, GET /sessions/me, POST /events
 * JWT: RS256 with Base64-encoded PEM keys from env
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;

app.get('/', (req, res) => {
  res.json({ status: '🔥 FIREneXus API is live', time: new Date() });
});

app.get('/health', (req, res) => {
  res.json({ ok: true, system: 'FIREneXus Core', port: PORT });
});

app.listen(PORT, () => {
  console.log(`✅ FIREneXus running on port ${PORT}`);
});
