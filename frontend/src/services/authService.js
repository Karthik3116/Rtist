// frontend/src/services/authService.js
import api from './api';

export async function register(payload) {
  return api.post('/auth/register', payload);
}

export async function login(identifier, password) {
  const res = await api.post('/auth/login', { identifier, password });
  if (res.data?.token) {
    localStorage.setItem('token', res.data.token);
    if (res.data.user) {
      // store small user snapshot
      const u = { id: res.data.user.id || res.data.user._id, username: res.data.user.username, role: res.data.user.role, email: res.data.user.email };
      localStorage.setItem('rt_user', JSON.stringify(u));
    }
  }
  return res;
}

export function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('rt_user');
}
