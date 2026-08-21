import axios from 'axios';
import { getRabbitChannel } from '../config/rabbitmq';
import { env } from '../config/env';

export async function startPrinterSimulator() {
  const channel = await getRabbitChannel();
  await channel.prefetch(1);
  console.log(`Printer simulator consuming ${env.RABBITMQ_QUEUE}`);
  await channel.consume(env.RABBITMQ_QUEUE, async (msg) => {
    if (!msg) return;
    const request = JSON.parse(msg.content.toString()) as { printJobId: string; webhookUrl: string };
    console.log(`Printer simulator: processing ${request.printJobId}`);
    await new Promise((resolve) => setTimeout(resolve, 4500));
    try {
      await axios.post(
        request.webhookUrl,
        { printJobId: request.printJobId, status: env.PRINTER_SIMULATOR_OUTCOME === 'failure' ? 'FAILURE' : 'SUCCESS' },
        { headers: { 'x-printer-webhook-secret': env.PRINTER_WEBHOOK_SECRET } },
      );
      channel.ack(msg);
      console.log(`Printer simulator: webhook delivered for ${request.printJobId}`);
    } catch (error) {
      console.error('Printer simulator webhook failed; requeueing.', error);
      channel.nack(msg, false, true);
    }
  });
}
