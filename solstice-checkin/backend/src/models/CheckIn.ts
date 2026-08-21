import { Schema, model } from 'mongoose';
import type { CheckInState, ProgressStepKey } from '../types/checkIn';

export interface CheckInDocument {
  checkInId: string;
  attendeeId: string;
  printJobId: string | null;
  status: CheckInState;
  step: ProgressStepKey;
  message: string;
  attempt: number;
  createdAt: Date;
  updatedAt: Date;
}

const schema = new Schema<CheckInDocument>(
  {
    checkInId: { type: String, required: true, unique: true, index: true },
    attendeeId: { type: String, required: true, unique: true, index: true },
    printJobId: { type: String, default: null, index: true },
    status: { type: String, required: true },
    step: { type: String, required: true },
    message: { type: String, required: true },
    attempt: { type: Number, required: true, default: 1 },
  },
  { timestamps: true },
);

export const CheckIn = model<CheckInDocument>('CheckIn', schema);
