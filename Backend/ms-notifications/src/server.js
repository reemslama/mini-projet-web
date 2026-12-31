const amqp = require('amqplib');
const axios = require('axios');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 8089);
const RABBIT_URL = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672';
const EUREKA_URL = process.env.EUREKA_URL || 'http://localhost:8761/eureka';

const notificationStore = [];
let rabbitChannel = null;

async function publishToQueue(queueName, payload) {
  if (!rabbitChannel) {
    return false;
  }
  await rabbitChannel.assertQueue(queueName, { durable: true });
  rabbitChannel.sendToQueue(queueName, Buffer.from(JSON.stringify(payload)), { persistent: true });
  console.log(`[ms-notifications] Événement publié sur ${queueName}:`, payload);
  return true;
}

async function connectRabbitMQ() {
  try {
    const conn = await amqp.connect(RABBIT_URL);
    conn.on('error', (err) => console.warn('[ms-notifications] RabbitMQ error:', err.message));
    conn.on('close', () => {
      rabbitChannel = null;
      console.warn('[ms-notifications] RabbitMQ déconnecté, reconnexion dans 5s...');
      setTimeout(connectRabbitMQ, 5000);
    });

    const channel = await conn.createChannel();
    rabbitChannel = channel;

    for (const q of ['challengePublishedQueue', 'challengePrizesQueue', 'challengeDeadlineQueue']) {
      await channel.assertQueue(q, { durable: true });
    }

    // Async 1 Consumer : écoute les publications et attributions de primes depuis MS1
    for (const queueName of ['challengePublishedQueue', 'challengePrizesQueue']) {
      await channel.consume(queueName, (msg) => {
        if (!msg) return;
        const raw = msg.content.toString();
        let parsed = raw;
        try {
          parsed = JSON.parse(raw);
        } catch (_e) {
          // conserve le texte brut si non JSON
        }
        notificationStore.push({
          source: 'RABBITMQ_CONSUMER',
          queue: queueName,
          receivedAt: new Date().toISOString(),
          payload: parsed
        });
        console.log(`[ms-notifications] Notification reçue [${queueName}] :`, parsed);
        channel.ack(msg);
      });
    }

    console.log('[ms-notifications] Connecté à RabbitMQ et à l’écoute des queues.');
  } catch (err) {
    console.warn(`[ms-notifications] RabbitMQ non disponible (${err.message}), nouvelle tentative dans 5s...`);
    setTimeout(connectRabbitMQ, 5000);
  }
}

async function registerWithEureka() {
  const instanceId = `ms-notifications:${PORT}`;
  const body = {
    instance: {
      instanceId,
      hostName: 'localhost',
      app: 'MS-NOTIFICATIONS',
      ipAddr: '127.0.0.1',
      status: 'UP',
      port: { $: PORT, '@enabled': 'true' },
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn'
      },
      healthCheckUrl: `http://localhost:${PORT}/actuator/health`,
      statusPageUrl: `http://localhost:${PORT}/actuator/health`,
      homePageUrl: `http://localhost:${PORT}/`
    }
  };
  try {
    await axios.post(`${EUREKA_URL}/apps/MS-NOTIFICATIONS`, body, {
      headers: { 'Content-Type': 'application/json' }
    });
    console.log(`[ms-notifications] Enregistré auprès d'Eureka (${instanceId})`);
    setInterval(async () => {
      try {
        await axios.put(`${EUREKA_URL}/apps/MS-NOTIFICATIONS/${instanceId}`);
      } catch (_e) {
        // ignore heartbeat failure when Eureka is down
      }
    }, 30000);
  } catch (_err) {
    console.log('[ms-notifications] Eureka non détecté au démarrage (mode autonome actif).');
  }
}

const app = createApp({
  rabbitPublisher: publishToQueue,
  notificationStore
});

app.listen(PORT, () => {
  console.log(`[ms-notifications] Node.js microservice démarré sur http://localhost:${PORT}`);
  connectRabbitMQ();
  registerWithEureka();
});
