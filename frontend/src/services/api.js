
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('arms_access');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export async function login(username, password) {
  const { data } = await api.post('/auth/token/', {
    username,
    password,
  });

  localStorage.setItem('arms_access', data.access);
  localStorage.setItem('arms_refresh', data.refresh);

  return data;
}

export async function register(payload) {
  return (await api.post('/auth/register/', payload)).data;
}

export async function me() {
  return (await api.get('/auth/me/')).data;
}

export async function updateMe(payload) {
  return (await api.patch('/auth/me/', payload)).data;
}

export default api;
