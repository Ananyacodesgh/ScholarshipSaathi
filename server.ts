import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  generateSopDraft,
  getScholarshipChecklist,
  isRateLimited,
  listScholarships,
  matchScholarships,
  subscribeAlerts,
} from './server/scholarshipService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/match', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ detail: 'Too many requests right now. Please wait a minute before trying again.' });
      return;
    }
    const result = await matchScholarships(req.body);
    res.status(result.status).json(result.body);
  });

  app.get('/api/scholarships', (_req, res) => {
    const result = listScholarships();
    res.status(result.status).json(result.body);
  });

  app.post('/api/alerts', (req, res) => {
    const result = subscribeAlerts(req.body);
    res.status(result.status).json(result.body);
  });

  app.get('/api/scholarships/:id/checklist', (req, res) => {
    const result = getScholarshipChecklist(Number(req.params.id));
    res.status(result.status).json(result.body);
  });

  app.post('/api/sop', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ detail: 'Too many requests right now. Please wait a minute before trying again.' });
      return;
    }
    const result = await generateSopDraft(req.body);
    res.status(result.status).json(result.body);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScholarSaathi listening on http://localhost:${PORT}`);
  });
}

startServer();
