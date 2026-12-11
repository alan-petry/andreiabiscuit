import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'https://api.andreiabiscuit.apnet.tech/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    // 401 no próprio login = senha errada: deixa a tela mostrar o erro em vez de recarregar
    const ehLogin = err.config?.url?.includes('/auth/login');
    if (err.response?.status === 401 && !ehLogin) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;
