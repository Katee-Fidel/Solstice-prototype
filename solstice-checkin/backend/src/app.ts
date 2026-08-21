import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { checkInRouter } from './routes/checkInRoutes';
import { webhookRouter } from './routes/webhookRoutes';
import { addSseClient } from './services/sseService';
import { errorHandler } from './middleware/errorHandler';

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN }));
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true, service: 'solstice-checkin-api' }));
app.get('/api/check-ins/events', (_req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
  res.write(`event: CONNECTED\ndata: ${JSON.stringify({ ok: true })}\n\n`);
  addSseClient(res);
});
app.use('/api/check-ins', checkInRouter);
app.use('/api/webhooks', webhookRouter);
app.use(errorHandler);
