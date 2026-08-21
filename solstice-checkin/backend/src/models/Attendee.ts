import { Schema, model } from 'mongoose';

export interface AttendeeDocument {
  attendeeId: string;
  name: string;
  registrationId: string;
  ticket: 'General Admission' | 'VIP' | 'Speaker';
}

const schema = new Schema<AttendeeDocument>(
  {
    attendeeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    registrationId: { type: String, required: true, unique: true, index: true },
    ticket: { type: String, enum: ['General Admission', 'VIP', 'Speaker'], required: true },
  },
  { timestamps: true },
);

export const Attendee = model<AttendeeDocument>('Attendee', schema);
