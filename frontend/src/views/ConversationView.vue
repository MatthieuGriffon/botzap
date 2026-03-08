<template>
  <div class="conversation">
    <!-- Header -->
    <header class="header">
      <button class="back-btn" @click="router.back()">←</button>
      <div class="header-info">
        <div class="header-phone">{{ conversation?.phone_number }}</div>
        <div class="header-status">{{ conversation?.bot_active ? '🤖 Bot ativo' : '👤 Atendimento humano' }}</div>
      </div>
      <button
        class="toggle"
        :class="{ active: conversation?.bot_active }"
        @click="toggleBot"
      >
        {{ conversation?.bot_active ? 'ON' : 'OFF' }}
      </button>
    </header>

    <!-- Messages -->
    <div class="messages" ref="messagesContainer">
      <div v-if="loading" class="loading">Carregando...</div>

      <div
        v-else
        v-for="msg in messages"
        :key="msg.id"
        class="message"
        :class="msg.direction === 'out' ? 'message-out' : 'message-in'"
      >
        <div class="bubble">
          <div class="bubble-content">{{ msg.content }}</div>
          <div class="bubble-time">{{ formatTime(msg.created_at) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import api from '../services/api';

const router = useRouter();
const route = useRoute();
const conversationId = route.params.id as string;

const conversation = ref<any>(null);
const messages = ref<any[]>([]);
const loading = ref(true);
const messagesContainer = ref<HTMLElement | null>(null);

onMounted(async () => {
  await loadMessages();
  scrollToBottom();
});

async function loadMessages() {
  try {
    const res = await api.get(`/conversations/${conversationId}/messages`);
   conversation.value = {
  ...res.data.conversation,
  phone_number: route.query.phone 
    ? decodeURIComponent(route.query.phone as string) 
    : res.data.conversation.id
};
    messages.value = res.data.messages;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

async function toggleBot() {
  try {
    const res = await api.patch(`/conversations/${conversationId}/bot`, {
      bot_active: !conversation.value.bot_active
    });
    conversation.value.bot_active = res.data.bot_active;
  } catch (e) {
    console.error(e);
  }
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
    }
  });
}

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}
</script>

<style scoped>
.conversation {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #0f172a;
  color: #f1f5f9;
  max-width: 600px;
  margin: 0 auto;
}

.header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
  position: sticky;
  top: 0;
  z-index: 10;
}

.back-btn {
  background: none;
  border: none;
  color: #f1f5f9;
  font-size: 22px;
  cursor: pointer;
  padding: 4px 8px;
  flex-shrink: 0;
}

.header-info {
  flex: 1;
  min-width: 0;
}

.header-phone {
  font-weight: 600;
  font-size: 15px;
}

.header-status {
  font-size: 12px;
  color: #64748b;
}

.toggle {
  padding: 8px 16px;
  border-radius: 20px;
  border: none;
  font-weight: 700;
  font-size: 13px;
  cursor: pointer;
  background: #ef4444;
  color: white;
  flex-shrink: 0;
  transition: background 0.2s;
}

.toggle.active {
  background: #25D366;
}

.messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #64748b;
}

.message {
  display: flex;
}

.message-in {
  justify-content: flex-start;
}

.message-out {
  justify-content: flex-end;
}

.bubble {
  max-width: 80%;
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 14px;
  line-height: 1.5;
}

.message-in .bubble {
  background: #1e293b;
  border-bottom-left-radius: 4px;
}

.message-out .bubble {
  background: #25D366;
  color: #000;
  border-bottom-right-radius: 4px;
}

.bubble-content {
  white-space: pre-wrap;
  word-break: break-word;
}

.bubble-time {
  font-size: 11px;
  opacity: 0.6;
  text-align: right;
  margin-top: 4px;
}
</style>