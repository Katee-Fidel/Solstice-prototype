export type TicketType = 'General Admission' | 'VIP' | 'Speaker';

export interface Attendee {
  attendeeId: string;
  name: string;
  registrationId: string;
  ticket: TicketType;
}

export type CheckInState =
  | 'READY'
  | 'SCANNING'
  | 'PENDING'
  | 'CHECKED_IN'
  | 'ALREADY_CHECKED_IN'
  | 'PRINT_FAILED'
  | 'ERROR';

export type ProgressStepKey = 'QR_SCANNED' | 'REQUEST_ACCEPTED' | 'BADGE_PRINTING' | 'WAITING_CONFIRMATION';

export interface CheckInOperation {
  checkInId: string;
  attendeeId: string;
  printJobId: string | null;
  status: CheckInState;
  message: string;
  timestamp: string;
  step: ProgressStepKey;
}

export interface ActivityEntry {
  id: string;
  attendeeName: string;
  registrationId: string;
  ticket: TicketType;
  status: CheckInState;
  timestamp: string;
}

export interface SseMessage {
  type: 'CHECK_IN_UPDATED';
  operation: CheckInOperation;
}
