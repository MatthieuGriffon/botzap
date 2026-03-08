<template>
  <div class="dashboard">
    <!-- Header -->
    <header class="header">
      <div class="header-left">
        <span class="logo">💬</span>
        <h1>BotZap</h1>
      </div>
      <div class="header-right">
        <router-link to="/settings" class="icon-btn">⚙️</router-link>
        <button class="icon-btn" @click="authStore.logout()">🚪</button>
      </div>
    </header>

    <!-- Bot global toggle -->
    <div class="global-bot" :class="{ inactive: !globalBotActive }">
      <div class="global-bot-info">
        <span class="global-bot-icon">🤖</span>
        <div>
          <div class="global-bot-title">Bot global</div>
          <div class="global-bot-status">{{ globalBotActive ? 'Ativo' : 'Inativo' }}</div>
        </div>
      </div>
      <button class="toggle" :class="{ active: globalBotActive }" @click="toggleGlobalBot">
        {{ globalBotActive ? 'ON' : 'OFF' }}
      </button>
    </div>

    <!-- Liste conversations -->
    <div class="conversations">
      <div v-if="loading" class="loading">Carregando...</div>

      <div v-else-if="conversations.length === 0" class="empty">
        Nenhuma conversa ainda
      </div>

      <router-link
        v-else
        v-for="conv in conversations"
        :key="conv.id"
        :to="`/conversations/${conv.id}?phone=${encodeURIComponent(conv.phone_number)}`"
        class="conv-card"
      >
        <div class="conv-avatar">{{ conv.phone_number.slice(-2) }}</div>
        <div class="conv-info">
          <div class="conv-header">
            <span class="conv-phone">{{ conv.phone_number }}</span>
            <span class="conv-time">{{ formatTime(conv.last_message_at) }}</span>
          </div>
          <div class="conv-preview">
            <span class="conv-direction">{{ conv.last_direction === 'out' ? '🤖' : '👤' }}</span>
            {{ conv.last_message?.slice(0, 60) }}{{ conv.last_message?.length > 60 ? '...' : '' }}
          </div>
        </div>
        <div class="conv-bot" :class="{ active: conv.bot_active }">
          {{ conv.bot_active ? '🟢' : '🔴' }}
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuthStore } from '../stores/auth';
import api from '../services/api';

const authStore = useAuthStore();
const conversations = ref<any[]>([]);
const loading = ref(true);
const globalBotActive = ref(true);

onMounted(async () => {
  await Promise.all([loadConversations(), loadSettings()]);
});

async function loadConversations() {
  try {
    const res = await api.get('/conversations');
    conversations.value = res.data;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

async function loadSettings() {
  try {
    const res = await api.get('/settings');
    globalBotActive.value = res.data.bot_active;
  } catch (e) {
    console.error(e);
  }
}

async function toggleGlobalBot() {
  try {
    const res = await api.patch('/settings', { bot_active: !globalBotActive.value });
    globalBotActive.value = res.data.bot_active;
  } catch (e) {
    console.error(e);
  }
}

function formatTime(dateStr: string) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 24) return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
</script>

<style scoped>
.dashboard {
  min-height: 100vh;
  background: #0f172a;
  color: #f1f5f9;
  max-width: 600px;
  margin: 0 auto;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: #1e293b;
  border-bottom: 1px solid #334155;
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo { font-size: 24px; }

h1 {
  font-size: 20px;
  font-weight: 700;
  margin: 0;
  color: #25D366;
}

.header-right {
  display: flex;
  gap: 8px;
}

.icon-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  padding: 4px;
  text-decoration: none;
}

.global-bot {
  margin: 16px;
  padding: 16px;
  background: #1e293b;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid #25D366;
}

.global-bot.inactive {
  border-color: #ef4444;
}

.global-bot-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.global-bot-icon { font-size: 28px; }

.global-bot-title {
  font-weight: 600;
  font-size: 16px;
}

.global-bot-status {
  font-size: 13px;
  color: #64748b;
}

.toggle {
  padding: 8px 20px;
  border-radius: 20px;
  border: none;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  background: #ef4444;
  color: white;
  transition: background 0.2s;
}

.toggle.active {
  background: #25D366;
}

.conversations {
  padding: 0 16px 16px;
}

.loading, .empty {
  text-align: center;
  padding: 40px;
  color: #64748b;
}

.conv-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px;
  background: #1e293b;
  border-radius: 12px;
  margin-bottom: 8px;
  text-decoration: none;
  color: inherit;
  transition: background 0.2s;
}

.conv-card:active {
  background: #334155;
}

.conv-avatar {
  width: 48px;
  height: 48px;
  background: #334155;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 16px;
  flex-shrink: 0;
}

.conv-info {
  flex: 1;
  min-width: 0;
}

.conv-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.conv-phone {
  font-weight: 600;
  font-size: 15px;
}

.conv-time {
  font-size: 12px;
  color: #64748b;
  flex-shrink: 0;
}

.conv-preview {
  font-size: 13px;
  color: #64748b;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.conv-direction {
  margin-right: 4px;
}

.conv-bot {
  font-size: 12px;
  flex-shrink: 0;
}
</style>