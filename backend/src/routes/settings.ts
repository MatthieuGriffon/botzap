import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authenticate } from '../middleware/auth';
import getPool from '../db';

export default async function settingsRoutes(app: FastifyInstance) {

  // GET /api/settings — Récupérer les paramètres
  app.get('/settings', {
    preHandler: authenticate
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const db = getPool();

    const result = await db.query(
      'SELECT bot_active, system_prompt, updated_at FROM bot_settings WHERE id = 1'
    );

    return reply.send(result.rows[0]);
  });

  // PATCH /api/settings — Modifier system prompt et/ou bot global
  app.patch<{ Body: { bot_active?: boolean; system_prompt?: string } }>('/settings', {
    preHandler: authenticate
  }, async (request, reply) => {
    const db = getPool();
    const { bot_active, system_prompt } = request.body;

    if (typeof bot_active === 'undefined' && typeof system_prompt === 'undefined') {
      return reply.status(400).send({ error: 'Rien à mettre à jour' });
    }

    const result = await db.query(`
      UPDATE bot_settings SET
        bot_active = COALESCE($1, bot_active),
        system_prompt = COALESCE($2, system_prompt),
        updated_at = NOW()
      WHERE id = 1
      RETURNING bot_active, system_prompt, updated_at
    `, [
      typeof bot_active !== 'undefined' ? bot_active : null,
      typeof system_prompt !== 'undefined' ? system_prompt : null
    ]);

    return reply.send(result.rows[0]);
  });
}