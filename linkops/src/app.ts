import 'dotenv/config';
import express from 'express';
import { config } from './config';
import { log } from './logger';
import { initDb } from './db';
import linksRouter from './routes/links';
import adminRouter from './routes/admin';
import redirectRouter from './routes/redirect';

const app = express();
app.use(express.json());

// Structured HTTP Request Middleware
app.use((req, res, next) => {
  const reqId = `req-${Math.random().toString(36).substring(2, 8)}`;
  (req as any).reqId = reqId;
  const start = Date.now();

  log('info', 'request received', { req_id: reqId, method: req.method, path: req.path });

  res.on('finish', () => {
    const duration_ms = Date.now() - start;
    if (res.statusCode >= 400) {
      log('error', 'request failed', { req_id: reqId, method: req.method, path: req.path, status: res.statusCode, duration_ms });
    } else {
      log('info', 'response sent', { req_id: reqId, method: req.method, path: req.path, status: res.statusCode, duration_ms });
    }
  });

  next();
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/links', linksRouter);
app.use('/api/admin', adminRouter);
app.use('/', redirectRouter);

const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
