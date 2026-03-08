import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import crypto from 'crypto';
import getPool from '../db';
import { generateReply } from '../services/claude';
import { sendMessage } from '../services/whatsapp';

// ============================================
// Types
// ============================================
interface WebhookVerifyQuery {
  'hub.mode': string;
  'hub.verify_token': string;
  'hub.challenge': string;
}

interface WhatsAppMessage {
  from: string;
  id: string;
  type: string;
  text?: { body: string };
  timestamp: string;
}

interface WebhookBody {
  object: string;
  entry: Array<{
    changes: Array<{
      value: {
        messages?: WhatsAppMessage[];
        statuses?: unknown[];
      };
    }>;
  }>;
}

// ============================================
// Vérification signature HMAC Meta
// ============================================
const verifySignature = (payload: string, signature: string): boolean => {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret) return false;

  const expected = `sha256=${crypto
    .createHmac('sha256', appSecret)
    .update(payload)
    .digest('hex')}`;

  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
};

// ============================================
// Plugin Fastify
// ============================================
export default async function webhookRoutes(app: FastifyInstance) {

  // GET — Vérification Meta
  app.get('/webhook', async (
    request: FastifyRequest<{ Querystring: WebhookVerifyQuery }>,
    reply: FastifyReply
  ) => {
    const mode = request.query['hub.mode'];
    const token = request.query['hub.verify_token'];
    const challenge = request.query['hub.challenge'];

    if (mode === 'subscribe' && token === process.env.WEBHOOK_VERIFY_TOKEN) {
      app.log.info('✅ Webhook Meta vérifié');
      return reply.status(200).send(challenge);
    }

    app.log.warn('❌ Webhook Meta — token invalide');
    return reply.status(403).send('Forbidden');
  });

  // POST — Réception messages
  app.post('/webhook', {
    config: { rawBody: true }
  }, async (
    request: FastifyRequest<{ Body: WebhookBody }>,
    reply: FastifyReply
  ) => {
    const signature = request.headers['x-hub-signature-256'] as string;
    if (!signature) {
      app.log.warn('❌ Signature manquante');
      return reply.status(401).send('Unauthorized');
    }

    const rawBody = (request as any).rawBody as string;
    if (!verifySignature(rawBody, signature)) {
      app.log.warn('❌ Signature invalide');
      return reply.status(401).send('Unauthorized');
    }

    // Meta attend toujours un 200 rapide
    reply.status(200).send('OK');

    const body = request.body;
    if (body.object !== 'whatsapp_business_account') return;

    for (const entry of body.entry) {
      for (const change of entry.changes) {
        const messages = change.value.messages;
        if (!messages?.length) continue;

        for (const message of messages) {
          if (message.type !== 'text') continue;
          await handleIncomingMessage(message, app);
        }
      }
    }
  });
}

// ============================================
// Traitement d'un message entrant
// ============================================
async function handleIncomingMessage(message: WhatsAppMessage, app: FastifyInstance) {
  const pool = getPool();
  const phoneNumber = `+${message.from}`;
  const content = message.text?.body || '';
  const waMessageId = message.id;

  app.log.info(`📩 Message reçu de ${phoneNumber} : ${content}`);

  try {
    // Anti-doublon
    const existing = await pool.query(
      'SELECT id FROM messages WHERE wa_message_id = $1',
      [waMessageId]
    );
    if (existing.rows.length > 0) {
      app.log.warn(`⚠️ Message ${waMessageId} déjà traité`);
      return;
    }

    // Upsert contact
    const contactResult = await pool.query(
      `INSERT INTO contacts (phone_number)
       VALUES ($1)
       ON CONFLICT (phone_number) DO UPDATE SET phone_number = EXCLUDED.phone_number
       RETURNING id`,
      [phoneNumber]
    );
    const contactId = contactResult.rows[0].id;

    // Upsert conversation
    const convResult = await pool.query(
      `INSERT INTO conversations (contact_id, last_message_at)
       VALUES ($1, NOW())
       ON CONFLICT (contact_id) DO UPDATE SET last_message_at = NOW()
       RETURNING id, bot_active`,
      [contactId]
    );
    const conversationId = convResult.rows[0].id;
    const botActive = convResult.rows[0].bot_active;

    // Sauvegarde message entrant
    await pool.query(
      `INSERT INTO messages (conversation_id, direction, content, wa_message_id)
       VALUES ($1, 'in', $2, $3)`,
      [conversationId, content, waMessageId]
    );

    app.log.info(`💾 Message sauvegardé — conversation ${conversationId}`);

    // Vérification bot global
    const settingsResult = await pool.query('SELECT bot_active FROM bot_settings WHERE id = 1');
    const globalBotActive = settingsResult.rows[0]?.bot_active;

    if (!globalBotActive || !botActive) {
      app.log.info(`🤖 Bot inactif pour ${phoneNumber}`);
      return;
    }

    // Génération réponse Claude
    app.log.info(`🤖 Appel Claude pour conversation ${conversationId}`);
    const reply = await generateReply(conversationId, content);

    // Envoi WhatsApp
    await sendMessage(phoneNumber, reply);
    app.log.info(`📤 Réponse envoyée à ${phoneNumber}`);

    // Sauvegarde réponse bot
    await pool.query(
      `INSERT INTO messages (conversation_id, direction, content)
       VALUES ($1, 'out', $2)`,
      [conversationId, reply]
    );

    // Mise à jour last_message_at
    await pool.query(
      `UPDATE conversations SET last_message_at = NOW() WHERE id = $1`,
      [conversationId]
    );

    app.log.info(`✅ Échange complet traité pour ${phoneNumber}`);

  } catch (err) {
    app.log.error({ err }, '❌ Erreur traitement message');
  }
}