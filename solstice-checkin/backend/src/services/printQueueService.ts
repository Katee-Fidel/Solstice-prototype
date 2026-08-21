import { getRabbitChannel } from '../config/rabbitmq';
import { env } from '../config/env';

export interface PrintRequestMessage {
  checkInId: string;
  attendeeId: string;
  printJobId: string;
  attendee: {
    name: string;
    registrationId: string;
    ticket: string;
  };
  requestedAt: string;
  webhookUrl: string;
}

export async function publishPrintRequest(message: PrintRequestMessage) {
  const channel = await getRabbitChannel();
  channel.sendToQueue(env.RABBITMQ_QUEUE, Buffer.from(JSON.stringify(message)), {
    persistent: true,
    contentType: 'application/json',
    messageId: message.printJobId,
  });
}
