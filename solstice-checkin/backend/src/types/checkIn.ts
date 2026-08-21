export type TicketType = 'General Admission' | 'VIP' | 'Speaker';

export type CheckInState =
  | 'READY'
  | 'SCANNING'
  | 'PENDING'
  | 'CHECKED_IN'
  | 'ALREADY_CHECKED_IN'
  | 'PRINT_FAILED'
  | 'ERROR';

export type ProgressStepKey =
  | 'QR_SCANNED'
  | 'REQUEST_ACCEPTED'
  | 'BADGE_PRINTING'
  | 'WAITING_CONFIRMATION';

export interface CheckInOperation {
  checkInId: string;
  attendeeId: string;
  printJobId: string | null;
  status: CheckInState;
  message: string;
  timestamp: string;
  step: ProgressStepKey;
}
