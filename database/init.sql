-- ============================================
-- BotZap — Initialisation de la base de données
-- ============================================

-- Extension pour générer des UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- TABLE : contacts
-- Un contact = un numéro WhatsApp client
-- ============================================
CREATE TABLE IF NOT EXISTS contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,  -- format E.164 ex: +5511999999999
    name VARCHAR(255),                          -- nom récupéré depuis WhatsApp si dispo
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLE : conversations
-- Une conversation = un fil avec un contact
-- ============================================
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id UUID NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
    bot_active BOOLEAN DEFAULT TRUE,            -- désactivation bot par conversation
    last_message_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLE : messages
-- Historique complet de tous les messages
-- ============================================
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    direction VARCHAR(4) NOT NULL CHECK (direction IN ('in', 'out')),
    content TEXT NOT NULL,
    wa_message_id VARCHAR(255) UNIQUE,          -- ID Meta, UNIQUE pour anti-doublon
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- TABLE : bot_settings
-- Paramètres globaux — une seule ligne
-- ============================================
CREATE TABLE IF NOT EXISTS bot_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    bot_active BOOLEAN DEFAULT TRUE,
    system_prompt TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CHECK (id = 1)
);

-- ============================================
-- INDEX pour les performances
-- ============================================
CREATE INDEX IF NOT EXISTS idx_conversations_contact_id ON conversations(contact_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_wa_message_id ON messages(wa_message_id);
CREATE INDEX IF NOT EXISTS idx_contacts_phone_number ON contacts(phone_number);

-- ============================================
-- Données initiales
-- ============================================
INSERT INTO bot_settings (id, bot_active, system_prompt)
VALUES (
    1,
    TRUE,
    'Você é um assistente virtual da empresa de aluguel de estruturas infláveis. Responda sempre em português brasileiro de forma cordial e profissional. Seja objetivo e prestativo.'
)
ON CONFLICT (id) DO NOTHING;