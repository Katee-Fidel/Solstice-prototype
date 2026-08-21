import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { env } from '../config/env';
import { handlePrinterWebhook } from '../services/checkInService';

const schema = z.object({
  printJobId: z.string().min(1),
  status: z.enum(['SUCCESS', 'FAILURE']),
});

export async function printerWebhook(req: Request, res: Response, next: NextFunction) {
  try {
    const providedSecret = req.header('x-printer-webhook-secret');
    if (providedSecret !== env.PRINTER_WEBHOOK_SECRET) {
      return res.status(401).json({ message: 'Invalid webhook secret.' });
    }

    const body = schema.parse(req.body);
    const result = await handlePrinterWebhook(body);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
