import { createClient } from 'redis';

const redisClient = createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: Number(process.env.REDIS_PORT) || 6379,
  }
});

redisClient.on('connect', () => {
  console.log('✅ Redis connecté');
});

redisClient.on('error', (err) => {
  console.error('❌ Erreur Redis :', err);
});

export default redisClient;