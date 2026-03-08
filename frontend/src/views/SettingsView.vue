<template>
  <div class="settings">
    <!-- Header -->
    <header class="header">
      <button class="back-btn" @click="router.back()">←</button>
      <h1>Configurações</h1>
    </header>

    <div class="content">
      <!-- Bot global -->
      <div class="section">
        <h2>Bot global</h2>
        <div class="card toggle-card" :class="{ inactive: !botActive }">
          <div class="toggle-info">
            <span class="toggle-icon">🤖</span>
            <div>
              <div class="toggle-title">Bot automático</div>
              <div class="toggle-subtitle">{{ botActive ? 'Respondendo automaticamente' : 'Desativado' }}</div>
            </div>
          </div>
          <button class="toggle" :class="{ active: botActive }" @click="toggleBot">
            {{ botActive ? 'ON' : 'OFF' }}
          </button>
        </div>
      </div>

      <!-- System prompt -->
      <div class="section">
        <h2>Prompt do bot</h2>
        <p class="section-desc">Defina como o bot deve se comportar e o que ele sabe sobre sua empresa.</p>
        <div class="card">
          <textarea
            v-model="systemPrompt"
            placeholder="Ex: Você é um assistente virtual da empresa..."
            rows="10"
            :disabled="saving"
          />
          <button class="save-btn" @click="saveSettings" :disabled="saving">
            {{ saving ? 'Salvando...' : '💾 Salvar' }}
          </button>
        </div>
      </div>

      <!-- Infos compte -->
      <div class="section">
        <h2>Conta</h2>
        <div class="card">
          <div class="account-info">
            <span>👤</span>
            <span>{{ authStore.token ? 'admin@botzap.online' : '' }}</span>
          </div>
          <button class="logout-btn" @click="authStore.logout()">
            🚪 Sair
          </button>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import api from '../services/api';

const router = useRouter();
const authStore = useAuthStore();

const botActive = ref(true);
const systemPrompt = ref('');
const saving = ref(false);
const toast = ref('');

onMounted(async () => {
  await loadSettings();
});

async function loadSettings() {
  try {
    const res = await api.get('/settings');
    botActive.value = res.data.bot_active;
    systemPrompt.value = res.data.system_prompt;
  } catch (e) {
    console.error(e);
  }
}

async function toggleBot() {
  try {
    const res = await api.patch('/settings', { bot_active: !botActive.value });
    botActive.value = res.data.bot_active;
    showToast(botActive.value ? '🤖 Bot ativado' : '⏸️ Bot desativado');
  } catch (e) {
    console.error(e);
  }
}

async function saveSettings() {
  saving.value = true;
  try {
    await api.patch('/settings', { system_prompt: systemPrompt.value });
    showToast('✅ Prompt salvo com sucesso!');
  } catch (e) {
    console.error(e);
    showToast('❌ Erro ao salvar');
  } finally {
    saving.value = false;
  }
}

function showToast(message: string) {
  toast.value = message;
  setTimeout(() => { toast.value = ''; }, 3000);
}
</script>

<style scoped>
.settings {
  min-height: 100vh;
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
}

h1 {
  font-size: 18px;
  font-weight: 700;
  margin: 0;
}

.content {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.section h2 {
  font-size: 13px;
  font-weight: 600;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin: 0 0 8px;
}

.section-desc {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 8px;
}

.card {
  background: #1e293b;
  border-radius: 12px;
  padding: 16px;
}

.toggle-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border: 1px solid #25D366;
}

.toggle-card.inactive {
  border-color: #ef4444;
}

.toggle-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.toggle-icon { font-size: 24px; }

.toggle-title {
  font-weight: 600;
  font-size: 15px;
}

.toggle-subtitle {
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
  transition: background 0.2s;
}

.toggle.active {
  background: #25D366;
}

textarea {
  width: 100%;
  background: #0f172a;
  border: 1px solid #334155;
  border-radius: 8px;
  color: #f1f5f9;
  font-size: 14px;
  padding: 12px;
  resize: vertical;
  box-sizing: border-box;
  font-family: inherit;
  line-height: 1.6;
}

textarea:focus {
  outline: none;
  border-color: #25D366;
}

.save-btn {
  width: 100%;
  margin-top: 12px;
  padding: 12px;
  background: #25D366;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.save-btn:hover:not(:disabled) {
  background: #1db954;
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.account-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  color: #94a3b8;
}

.logout-btn {
  width: 100%;
  padding: 12px;
  background: #1e293b;
  color: #ef4444;
  border: 1px solid #ef4444;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.logout-btn:hover {
  background: #ef444420;
}

.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: #1e293b;
  color: #f1f5f9;
  padding: 12px 24px;
  border-radius: 24px;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
  border: 1px solid #334155;
  z-index: 100;
  white-space: nowrap;
}
</style>