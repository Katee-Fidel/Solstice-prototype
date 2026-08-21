import amqp, { Channel, Connection, ConsumeMessage } from 'amqplib';
import { env } from './env';

let connection: Connection | null = null;
let channel: Channel | null = null;

type ConsumeHandler = (msg: ConsumeMessage | null) => void | Promise<void>;

class InMemoryChannel {
  private queue: ConsumeMessage[] = [];
  private consumer: ConsumeHandler | null = null;
  private draining = false;

  async assertQueue() {
    return { queue: env.RABBITMQ_QUEUE };
  }

  async prefetch() {
    return;
  }

  sendToQueue(_queue: string, content: Buffer) {
    this.queue.push(this.toMessage(content));
    void this.drain();
    return true;
  }

  async consume(_queue: string, onMessage: ConsumeHandler) {
    this.consumer = onMessage;
    void this.drain();
    return { consumerTag: 'memory' };
  }

  ack(_msg: ConsumeMessage) {
    return;
  }

  nack(msg: ConsumeMessage, _allUpTo = false, requeue = true) {
    if (requeue) {
      this.queue.push(msg);
      void this.drain();
    }
  }

  async close() {
    this.consumer = null;
    this.queue = [];
  }

  private toMessage(content: Buffer): ConsumeMessage {
    return { content } as ConsumeMessage;
  }

  private async drain() {
    if (this.draining || !this.consumer) return;
    this.draining = true;
    while (this.queue.length && this.consumer) {
      const msg = this.queue.shift();
      if (!msg) break;
      await this.consumer(msg);
    }
    this.draining = false;
  }
}

function useInMemoryQueue() {
  return env.RABBITMQ_URL.startsWith('memory://');
}

export async function getRabbitChannel() {
  if (channel) return channel;

  if (useInMemoryQueue()) {
    console.log('Using in-memory print queue (RabbitMQ not configured)');
    channel = new InMemoryChannel() as unknown as Channel;
    return channel;
  }

  connection = await amqp.connect(env.RABBITMQ_URL);
  channel = await connection.createChannel();
  await channel.assertQueue(env.RABBITMQ_QUEUE, { durable: true });
  return channel;
}

export async function closeRabbit() {
  await channel?.close();
  await connection?.close();
  channel = null;
  connection = null;
}
