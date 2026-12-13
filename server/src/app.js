import express from 'express';
import cors from 'cors';
import { createApiRouter } from './routes/api.js';

export function createApp(store, io = null) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', createApiRouter(store, io));

  app.use((err, _req, res, _next) => {
    console.error('[Server Error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
