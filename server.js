/**
 * FIREneXus API Stub — Node/Express
 * Endpoints: POST /auth/prepare, GET /sessions/me, POST /events
 * JWT: RS256 with Base64-encoded PEM keys from env
 */
// server.js  (ESM: "type": "module" in package.json)
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();

// ── Config
const PORT = Number(process.env.PORT || 8080);
// Allow your site to call the API
// If WEBSITE_BASE is set, we restrict CORS to that; else allow all (dev-friendly)
const WEBSITE_BASE = process.env.WEBSITE_BASE || '*';

// ── Middleware
app.use(helmet());
app.use(cors({
  origin: WEBSITE_BASE === '*' ? true : [WEBSITE_BASE],
}));
app.use(express.json());

// ── Routes
app.get('/', (req, res) => {
  res.json({ status: '🔥 FIREneXus API is live', time: new Date().toISOString() });
});

app.get('/health', (req, res) => {
  res.json({ ok: true, system: 'FIREneXus Core', port: String(PORT) });
});

// NEW: Contact endpoint
app.post('/contact', async (req, res) => {
  try {
    const { email, message } = req.body || {};

    // Very light validation
    const okEmail = typeof email === 'string' && email.includes('@');
    const okMsg = typeof message === 'string' && message.trim().length > 0;

    if (!okEmail || !okMsg) {
      return res.status(400).json({ ok: false, error: 'Invalid email or message' });
    }

    // Make a simple log entry
    const entry = {
      id: Math.random().toString(36).slice(2),
      email,
      message: message.trim(),
      at: new Date().toISOString(),
      ip: req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '',
      ua: req.headers['user-agent'] || ''
    };

    console.log('[CONTACT]', entry);

    // OPTIONAL: forward to a webhook (e.g., Slack/Zapier/Make) if you add a URL
    // Set WEBHOOK_URL in Render’s env vars to enable.
    if (process.env.WEBHOOK_URL) {
      try {
        await fetch(process.env.WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
      } catch (e) {
        console.warn('Webhook error:', e?.message || e);
      }
    }

    return res.json({ ok: true, id: entry.id });
  } catch (e) {
    console.error('Contact error:', e);
    return res.status(500).json({ ok: false, error: 'Server error' });
  }
});

// ── Start
app.listen(PORT, () => {
  console.log(`✅ FIREneXus running on :${PORT}`);
});
