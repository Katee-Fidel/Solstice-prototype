import { Router } from 'express';
import { printerWebhook } from '../controllers/webhookController';

export const webhookRouter = Router();
webhookRouter.post('/printer', printerWebhook);
