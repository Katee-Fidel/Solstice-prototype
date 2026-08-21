import type { Response } from 'express';
import type { CheckInOperation } from '../types/checkIn';

const clients = new Set<Response>();

export function addSseClient(res: Response) {
  clients.add(res);
  res.on('close', () => clients.delete(res));
}

export function publishCheckInUpdate(operation: CheckInOperation) {
  const payload = JSON.stringify({ type: 'CHECK_IN_UPDATED', operation });
  for (const res of clients) {
    res.write(`event: CHECK_IN_UPDATED\ndata: ${payload}\n\n`);
  }
}
