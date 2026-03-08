import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '../services/api';
import router from '../router';

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'));
  const isAuthenticated = ref<boolean>(!!token.value);

  async function login(email: string, password: string) {
    const response = await api.post('/auth/login', { email, password });
    token.value = response.data.token;
    isAuthenticated.value = true;
    localStorage.setItem('token', response.data.token);
    await router.push('/');
  }

  function logout() {
    token.value = null;
    isAuthenticated.value = false;
    localStorage.removeItem('token');
    router.push('/login');
  }

  return { token, isAuthenticated, login, logout };
});