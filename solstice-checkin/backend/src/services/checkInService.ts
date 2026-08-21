import crypto from 'node:crypto';
import { Attendee } from '../models/Attendee';
import { CheckIn } from '../models/CheckIn';
import type { CheckInDocument } from '../models/CheckIn';
import type { CheckInOperation } from '../types/checkIn';
import { publishCheckInUpdate } from './sseService';
import { publishPrintRequest } from './printQueueService';

function operationFrom(doc: CheckInDocument): CheckInOperation {
  return {
    checkInId: doc.checkInId,
    attendeeId: doc.attendeeId,
    printJobId: doc.printJobId,
    status: doc.status,
    message: doc.message,
    timestamp: doc.updatedAt.toISOString(),
    step: doc.step,
  };
}

export async function findAttendee(code: string) {
  return Attendee.findOne({ $or: [{ attendeeId: code }, { registrationId: code }] }).lean();
}

export async function requestCheckIn(code: string) {
  const attendee = await findAttendee(code);
  if (!attendee) {
    return {
      attendee: null,
      operation: {
        checkInId: crypto.randomUUID(),
        attendeeId: code,
        printJobId: null,
        status: 'ERROR' as const,
        message: "We couldn't find that QR code in the attendee list.",
        timestamp: new Date().toISOString(),
        step: 'QR_SCANNED' as const,
      },
    };
  }

  const existing = await CheckIn.findOne({ attendeeId: attendee.attendeeId }).lean();
  if (existing) {
    const existingOperation = operationFrom(existing);
    const status = existing.status === 'CHECKED_IN' ? 'ALREADY_CHECKED_IN' : existing.status;
    return {
      attendee,
      operation: {
        ...existingOperation,
        status,
        message:
          status === 'ALREADY_CHECKED_IN'
            ? 'No additional badge was printed.'
            : existing.message,
        timestamp: new Date().toISOString(),
      },
    };
  }

  const checkInId = crypto.randomUUID();
  const printJobId = crypto.randomUUID();

  // Unique attendeeId is the concurrency guard. If another kiosk wins the race,
  // MongoDB rejects this insert and we return the existing operation instead.
  try {
    const created = await CheckIn.create({
      checkInId,
      attendeeId: attendee.attendeeId,
      printJobId,
      status: 'PENDING',
      step: 'REQUEST_ACCEPTED',
      message: "Your check-in has been received. We're waiting for the badge printer to confirm.",
      attempt: 1,
    });

    const operation = operationFrom(created);

    await publishPrintRequest({
      checkInId,
      attendeeId: attendee.attendeeId,
      printJobId,
      attendee: {
        name: attendee.name,
        registrationId: attendee.registrationId,
        ticket: attendee.ticket,
      },
      requestedAt: new Date().toISOString(),
      webhookUrl: 'http://localhost:4000/api/webhooks/printer',
    });

    publishCheckInUpdate(operation);
    return { attendee, operation };
  } catch (error: any) {
    if (error?.code === 11000) {
      const raceWinner = await CheckIn.findOne({ attendeeId: attendee.attendeeId }).lean();
      if (raceWinner) {
        return {
          attendee,
          operation: operationFrom(raceWinner),
        };
      }
    }
    throw error;
  }
}

export async function retryCheckIn(attendeeId: string) {
  const attendee = await Attendee.findOne({ attendeeId }).lean();
  if (!attendee) return null;

  const current = await CheckIn.findOne({ attendeeId });
  if (!current) return requestCheckIn(attendeeId);
  if (current.status === 'CHECKED_IN') {
    return { attendee, operation: { ...operationFrom(current), status: 'ALREADY_CHECKED_IN' as const, message: 'No additional badge was printed.', timestamp: new Date().toISOString() } };
  }
  if (current.status === 'PENDING') {
    return { attendee, operation: operationFrom(current) };
  }

  current.attempt += 1;
  current.printJobId = crypto.randomUUID();
  current.status = 'PENDING';
  current.step = 'REQUEST_ACCEPTED';
  current.message = "Your retry has been received. We're waiting for the badge printer to confirm.";
  await current.save();

  const operation = operationFrom(current);
  await publishPrintRequest({
    checkInId: current.checkInId,
    attendeeId: attendee.attendeeId,
    printJobId: current.printJobId,
    attendee: { name: attendee.name, registrationId: attendee.registrationId, ticket: attendee.ticket },
    requestedAt: new Date().toISOString(),
    webhookUrl: 'http://localhost:4000/api/webhooks/printer',
  });
  publishCheckInUpdate(operation);
  return { attendee, operation };
}

export async function handlePrinterWebhook(input: {
  printJobId: string;
  status: 'SUCCESS' | 'FAILURE';
}) {
  const current = await CheckIn.findOne({ printJobId: input.printJobId });

  // No record means the webhook is unknown. Ignore it safely.
  if (!current) return { applied: false, reason: 'UNKNOWN_PRINT_JOB' };

  const nextStatus = input.status === 'SUCCESS' ? 'CHECKED_IN' : 'PRINT_FAILED';
  current.status = nextStatus;
  current.step = 'WAITING_CONFIRMATION';
  current.message = input.status === 'SUCCESS' ? 'Badge printed successfully.' : "We couldn't confirm your badge was printed.";
  await current.save();

  const operation = operationFrom(current);
  publishCheckInUpdate(operation);
  return { applied: true, operation };
}

export async function getActivity() {
  const records = await CheckIn.find().sort({ updatedAt: -1 }).limit(8).lean();
  const attendees = await Attendee.find({ attendeeId: { $in: records.map((r) => r.attendeeId) } }).lean();
  const byId = new Map(attendees.map((a) => [a.attendeeId, a]));
  return records.map((r) => ({
    id: r.checkInId,
    attendeeName: byId.get(r.attendeeId)?.name ?? r.attendeeId,
    registrationId: byId.get(r.attendeeId)?.registrationId ?? r.attendeeId,
    ticket: byId.get(r.attendeeId)?.ticket ?? 'General Admission',
    status: r.status,
    timestamp: r.updatedAt.toISOString(),
  }));
}

export async function resetDemo() {
  await CheckIn.deleteMany({});
}
