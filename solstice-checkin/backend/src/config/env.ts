import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/solstice_checkin'),
  RABBITMQ_URL: z.string().default('amqp://guest:guest@127.0.0.1:5672'),
  RABBITMQ_QUEUE: z.string().default('print.requests'),
  FRONTEND_ORIGIN: z.string().default('http://localhost:3000'),
  PRINTER_WEBHOOK_SECRET: z.string().default('change-me'),
  PRINTER_SIMULATOR_OUTCOME: z.enum(['success', 'failure']).default('success'),
});

export const env = schema.parse(process.env);
