import { connectDatabase } from '../config/database';
import { Attendee } from '../models/Attendee';
import mongoose from 'mongoose';

const attendees = [
  { attendeeId: 'att_001', name: 'Sarah Kim', registrationId: 'SOL-001', ticket: 'General Admission' },
  { attendeeId: 'att_002', name: 'Daniel Mwangi', registrationId: 'SOL-002', ticket: 'VIP' },
  { attendeeId: 'att_003', name: 'Maya Patel', registrationId: 'SOL-003', ticket: 'Speaker' },
];

async function main() {
  await connectDatabase();
  await Attendee.deleteMany({});
  await Attendee.insertMany(attendees);
  console.log('Seeded 3 demo attendees.');
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
