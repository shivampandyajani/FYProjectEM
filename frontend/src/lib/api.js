import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const getAuthHeaders = () => {
  const token = localStorage.getItem('performl_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const api = axios.create({ baseURL: API });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('performl_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('performl_token');
      localStorage.removeItem('performl_user');
      window.location.href = '/';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  me: () => api.get('/auth/me'),
};

export const dashboardAPI = {
  overview: () => api.get('/dashboard/overview'),
  demographics: () => api.get('/dashboard/demographics'),
  timeSeries: () => api.get('/dashboard/time-series'),
  performance: () => api.get('/dashboard/performance'),
  attrition: () => api.get('/dashboard/attrition'),
};

export const mlAPI = {
  insights: () => api.get('/ml/insights'),
};

export const employeeAPI = {
  list: (params) => api.get('/employees', { params }),
  get: (id) => api.get(`/employees/${id}`),
  filters: () => api.get('/filters'),
};

export const leaderboardAPI = {
  get: () => api.get('/leaderboard'),
};

export const workforceAPI = {
  analytics: () => api.get('/workforce-analytics'),
};

export const compensationAPI = {
  analytics: () => api.get('/compensation-analytics'),
};

export default api;
