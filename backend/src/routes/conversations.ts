import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authenticate } from '../middleware/auth';
import getPool from '../db';

export default async function conversationRoutes(app: FastifyInstance) {

  // GET /api/conversations — Liste toutes les conversations
  app.get('/conversations', {
    preHandler: authenticate
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    const db = getPool();

    const result = await db.query(`
      SELECT 
        c.id,
        c.bot_active,
        c.last_message_at,
        c.created_at,
        ct.phone_number,
        ct.name,
        (
          SELECT content FROM messages 
          WHERE conversation_id = c.id 
          ORDER BY created_at DESC LIMIT 1
        ) as last_message,
        (
          SELECT direction FROM messages 
          WHERE conversation_id = c.id 
          ORDER BY created_at DESC LIMIT 1
        ) as last_direction
      FROM conversations c
      JOIN contacts ct ON ct.id = c.contact_id
      ORDER BY c.last_message_at DESC NULLS LAST
    `);

    return reply.send(result.rows);
  });

  // GET /api/conversations/:id/messages — Historique d'une conversation
  app.get<{ Params: { id: string } }>('/conversations/:id/messages', {
    preHandler: authenticate
  }, async (request, reply) => {
    const db = getPool();
    const { id } = request.params;

    // Vérifier que la conversation existe
    const conv = await db.query(
      'SELECT id, bot_active FROM conversations WHERE id = $1',
      [id]
    );
    if (!conv.rows.length) {
      return reply.status(404).send({ error: 'Conversation introuvable' });
    }

    const messages = await db.query(`
      SELECT id, direction, content, created_at
      FROM messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
    `, [id]);

    return reply.send({
      conversation: conv.rows[0],
      messages: messages.rows
    });
  });

  // PATCH /api/conversations/:id/bot — Toggle bot actif/inactif
  app.patch<{ Params: { id: string }; Body: { bot_active: boolean } }>('/conversations/:id/bot', {
    preHandler: authenticate
  }, async (request, reply) => {
    const db = getPool();
    const { id } = request.params;
    const { bot_active } = request.body;

    if (typeof bot_active !== 'boolean') {
      return reply.status(400).send({ error: 'bot_active doit être un boolean' });
    }

    const result = await db.query(
      `UPDATE conversations SET bot_active = $1 WHERE id = $2 RETURNING id, bot_active`,
      [bot_active, id]
    );

    if (!result.rows.length) {
      return reply.status(404).send({ error: 'Conversation introuvable' });
    }

    return reply.send(result.rows[0]);
  });
}