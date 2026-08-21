import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from '../services/checkInService';

const codeSchema = z.object({ code: z.string().min(1) });
const attendeeSchema = z.object({ attendeeId: z.string().min(1) });

export async function postCheckIn(req: Request, res: Response, next: NextFunction) {
  try {
    const { code } = codeSchema.parse(req.body);
    const result = await service.requestCheckIn(code);
    res.status(result.operation.status === 'ERROR' ? 404 : 200).json(result.operation);
  } catch (error) {
    next(error);
  }
}

export async function postRetry(req: Request, res: Response, next: NextFunction) {
  try {
    const { attendeeId } = attendeeSchema.parse(req.body);
    const result = await service.retryCheckIn(attendeeId);
    if (!result) return res.status(404).json({ message: 'Attendee not found.' });
    res.json(result.operation);
  } catch (error) {
    next(error);
  }
}

export async function getActivity(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await service.getActivity());
  } catch (error) {
    next(error);
  }
}

export async function resetDemo(_req: Request, res: Response, next: NextFunction) {
  try {
    await service.resetDemo();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

export async function demoPrinter(req: Request, res: Response, next: NextFunction) {
  try {
    const status = z.object({ status: z.enum(['SUCCESS', 'FAILURE']) }).parse(req.body).status;
    const current = await (await import('../models/CheckIn')).CheckIn.findOne({ status: 'PENDING' }).lean();
    if (!current?.printJobId) return res.status(409).json({ message: 'No pending print job.' });
    const result = await service.handlePrinterWebhook({ printJobId: current.printJobId, status });
    res.json(result);
  } catch (error) {
    next(error);
  }
}
