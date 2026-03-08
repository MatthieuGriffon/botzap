import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import rawBody from 'fastify-raw-body';
import getPool from './db';
import redisClient from './redis';
import webhookRoutes from './routes/webhook';
import authRoutes from './routes/auth';
import conversationRoutes from './routes/conversations';
import settingsRoutes from './routes/settings';


const app = Fastify({
  logger: {
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'HH:MM:ss',
        ignore: 'pid,hostname'
      }
    }
  }
});

const start = async () => {
  // ============================================
  // Connexions BDD
  // ============================================
  try {
    const pool = getPool();
    await pool.query('SELECT 1');
    app.log.info('✅ PostgreSQL connecté');
  } catch (err) {
    app.log.error({ err }, '❌ PostgreSQL connexion échouée');
    process.exit(1);
  }

  try {
    await redisClient.connect();
    app.log.info('✅ Redis connecté');
  } catch (err) {
    app.log.error({ err }, '❌ Redis connexion échouée');
    process.exit(1);
  }

  // ============================================
  // Plugins
  // ============================================
  await app.register(rawBody, {
    field: 'rawBody',
    global: false,
    encoding: 'utf8',
    runFirst: true
  });

  await app.register(helmet);

  await app.register(cors, {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH']
  });

  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute'
  });

  await app.register(jwt, {
    secret: process.env.JWT_SECRET || 'botzap-secret-change-in-prod'
  });

  // ============================================
  // Routes
  // ============================================
  await app.register(webhookRoutes, { prefix: '/api' });
  await app.register(authRoutes, { prefix: '/api' });
  await app.register(conversationRoutes, { prefix: '/api' });
  await app.register(settingsRoutes, { prefix: '/api' });

  // ============================================
  // Route de santé
  // ============================================
  app.get('/health', async () => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString()
    };
  });

  // ============================================
  // Démarrage
  // ============================================
  const PORT = Number(process.env.PORT) || 3000;
  const HOST = '0.0.0.0';

  try {
    await app.listen({ port: PORT, host: HOST });
    app.log.info(`🚀 BotZap backend démarré sur le port ${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();