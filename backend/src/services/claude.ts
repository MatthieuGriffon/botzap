import Anthropic from "@anthropic-ai/sdk";
import getPool from "../db";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function generateReply(
  conversationId: string,
  newMessage: string
): Promise<string> {
  const db = getPool();

  // Récupérer le system prompt depuis la BDD
  const settings = await db.query(
    `SELECT system_prompt FROM bot_settings WHERE id = 1`
  );
  const systemPrompt =
    settings.rows[0]?.system_prompt ?? "Você é um assistente virtual.";

  // Historique — mapper direction → role Claude
  const history = await db.query(
    `SELECT direction, content FROM messages
     WHERE conversation_id = $1
     ORDER BY created_at ASC`,
    [conversationId]
  );

  const messages: { role: "user" | "assistant"; content: string }[] =
    history.rows.map((row) => ({
      role: row.direction === "in" ? "user" : "assistant",
      content: row.content,
    }));

  // Ajouter le message entrant courant
  messages.push({ role: "user", content: newMessage });

  const response = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 1024,
    system: systemPrompt,
    messages,
  });

  const block = response.content[0];
  return block.type === "text" ? block.text : "";
}