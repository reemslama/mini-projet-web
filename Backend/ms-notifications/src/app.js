const express = require('express');
const cors = require('cors');
const axios = require('axios');

function createApp({
  httpClient = axios,
  rabbitPublisher = null,
  ms1BaseUrl = process.env.MS1_URL || 'http://localhost:8081',
  ms2BaseUrl = process.env.MS2_URL || 'http://localhost:8082',
  ms6BaseUrl = process.env.MS6_URL || 'http://localhost:8086',
  notificationStore = []
} = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/actuator/health', (_req, res) => {
    res.json({
      status: 'UP',
      service: 'ms-notifications',
      technology: 'Node.js / Express',
      notificationsCount: notificationStore.length
    });
  });

  app.get('/api/notifications', (_req, res) => {
    res.json({
      count: notificationStore.length,
      items: notificationStore
    });
  });

  /**
   * Sync 1 (Node.js -> MS1 + MS2):
   * Construit un digest organisateur pour un défi (cagnotte, compte à rebours, candidatures, urgence).
   */
  app.get('/api/notifications/challenges/:challengeId/digest', async (req, res) => {
    const { challengeId } = req.params;
    try {
      const challengeResp = await httpClient.get(`${ms1BaseUrl}/api/challenges/${challengeId}`);
      const challenge = challengeResp.data;

      let applications = [];
      let ms2Available = true;
      try {
        const appsResp = await httpClient.get(`${ms2BaseUrl}/api/challenges/${challengeId}/applications`);
        applications = Array.isArray(appsResp.data) ? appsResp.data : [];
      } catch (_err) {
        ms2Available = false;
      }

      const prizes = Array.isArray(challenge.prizes) ? challenge.prizes : [];
      const totalPrizePool = prizes.reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const currency = prizes[0]?.currency || 'EUR';

      const now = Date.now();
      const deadlineMs = challenge.deadline ? new Date(challenge.deadline).getTime() : null;
      const hoursRemaining = deadlineMs ? Math.round(((deadlineMs - now) / 3600000) * 10) / 10 : null;

      let urgencyLevel = 'ACTIVE';
      if (challenge.status === 'CLOSED' || challenge.status === 'CANCELLED') {
        urgencyLevel = 'CLOSED';
      } else if (hoursRemaining !== null && hoursRemaining <= 0) {
        urgencyLevel = 'EXPIRED';
      } else if (hoursRemaining !== null && hoursRemaining <= 48) {
        urgencyLevel = 'CRITICAL';
      }

      const acceptedCount = applications.filter((a) => String(a.statut).toUpperCase() === 'ACCEPTED').length;
      const recommendation =
        urgencyLevel === 'EXPIRED'
          ? 'Échéance dépassée : déclenchez un rappel ou clôturez le défi.'
          : acceptedCount === 0
            ? 'Aucune candidature acceptée pour le moment : relancez la visibilité du défi.'
            : `${acceptedCount} candidature(s) acceptée(s) : suivez les soumissions avant la clôture.`;

      res.json({
        challengeId: challenge.id || challengeId,
        title: challenge.title,
        status: challenge.status,
        totalPrizePool,
        currency,
        hoursRemaining,
        urgencyLevel,
        applicantCount: applications.length,
        acceptedCount,
        ms2Available,
        recommendation
      });
    } catch (err) {
      const status = err.response?.status || 503;
      res.status(status).json({
        error: status === 404 ? 'Défi introuvable dans MS1' : 'MS1 Challenges indisponible',
        details: err.message
      });
    }
  });

  /**
   * Sync 2 (Node.js -> MS2 + MS6):
   * Tableau de bord développeur combinant profil (MS2), réputation/badges (MS6) et notifications reçues.
   */
  app.get('/api/notifications/developers/:developerId/dashboard', async (req, res) => {
    const { developerId } = req.params;
    try {
      const userResp = await httpClient.get(`${ms2BaseUrl}/api/users/${developerId}`);
      const user = userResp.data;

      let reputation = { score: 0, challengesWon: 0, submissionsPassed: 0, badges: [] };
      let ms6Available = true;
      try {
        const repResp = await httpClient.get(`${ms6BaseUrl}/api/developers/${developerId}/reputation`);
        reputation = repResp.data || reputation;
      } catch (err) {
        if (err.response?.status !== 404) {
          ms6Available = false;
        }
      }

      const score = Number(reputation.score || 0);
      const tier =
        score >= 500 ? 'LEGEND' : score >= 250 ? 'EXPERT' : score >= 100 ? 'CHALLENGER' : 'ROOKIE';

      res.json({
        developerId,
        fullName: `${user.prenom || ''} ${user.nom || ''}`.trim() || user.pseudo || developerId,
        pseudo: user.pseudo,
        githubUsername: user.githubUsername || null,
        reputationScore: score,
        reputationTier: tier,
        challengesWon: reputation.challengesWon || 0,
        submissionsPassed: reputation.submissionsPassed || 0,
        badges: Array.isArray(reputation.badges) ? reputation.badges : [],
        ms6Available,
        recentNotifications: notificationStore.slice(-5).reverse()
      });
    } catch (err) {
      const status = err.response?.status || 503;
      res.status(status).json({
        error: status === 404 ? 'Développeur introuvable dans MS2' : 'MS2 Participants indisponible',
        details: err.message
      });
    }
  });

  /**
   * Async 2 Producer (Node.js -> RabbitMQ challengeDeadlineQueue -> MS1):
   * Vérifie le défi auprès de MS1 puis publie un rappel d'échéance dans RabbitMQ.
   */
  app.post('/api/notifications/challenges/:challengeId/remind-deadline', async (req, res) => {
    const { challengeId } = req.params;
    try {
      const challengeResp = await httpClient.get(`${ms1BaseUrl}/api/challenges/${challengeId}`);
      const challenge = challengeResp.data;

      const eventPayload = {
        eventType: 'DEADLINE_REMINDER',
        challengeId: challenge.id || challengeId,
        title: challenge.title,
        deadline: challenge.deadline,
        status: challenge.status,
        triggeredBy: 'ms-notifications-nodejs',
        sentAt: new Date().toISOString()
      };

      let published = false;
      if (rabbitPublisher) {
        published = await rabbitPublisher('challengeDeadlineQueue', eventPayload);
      }

      notificationStore.push({
        source: 'OUTBOUND_DEADLINE_REMINDER',
        queue: 'challengeDeadlineQueue',
        receivedAt: new Date().toISOString(),
        payload: eventPayload
      });

      res.status(202).json({
        status: published ? 'PUBLISHED_TO_RABBITMQ' : 'STORED_BROKER_OFFLINE',
        queue: 'challengeDeadlineQueue',
        event: eventPayload
      });
    } catch (err) {
      const status = err.response?.status || 503;
      res.status(status).json({
        error: status === 404 ? 'Défi introuvable dans MS1' : 'Impossible de contacter MS1',
        details: err.message
      });
    }
  });

  return app;
}

module.exports = { createApp };
