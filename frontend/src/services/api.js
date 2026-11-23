import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to attach JWT token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nse_fno_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => Promise.reject(error));

// Dashboard & System
export const getDashboardSummary = () => api.get('/dashboard/summary');
export const getSystemStatus = () => api.get('/dashboard/status');

// Stocks
export const getStocks = (params = {}) => api.get('/stocks', { params });
export const getStockBySymbol = (symbol) => api.get(`/stocks/${symbol}`);
export const getStocksByCategory = (category) => api.get(`/stocks/category/${category}`);
export const searchStocks = (q) => api.get('/stocks/search', { params: { q } });

// Options
export const getOptionChain = (symbol, expiry) => api.get(`/options/${symbol}/chain`, { params: { expiry } });
export const getExpiries = (symbol) => api.get(`/options/${symbol}/expiries`);
export const getOptionSummary = (symbol) => api.get(`/options/${symbol}`);

// Corporate Events
export const getEvents = (params = {}) => api.get('/events', { params });
export const getUpcomingEvents = (limit = 20) => api.get('/events/upcoming', { params: { limit } });
export const getEventsBySymbol = (symbol) => api.get(`/events/${symbol}`);

// News
export const getNews = (params = {}) => api.get('/news', { params });
export const getImportantNews = () => api.get('/news/important');
export const getNewsBySymbol = (symbol) => api.get(`/news/${symbol}`);

// Announcements
export const getAnnouncements = (params = {}) => api.get('/announcements', { params });
export const getAnnouncementsBySymbol = (symbol) => api.get(`/announcements/${symbol}`);

// Watchlists
export const getWatchlists = () => api.get('/watchlists');
export const createWatchlist = (data) => api.post('/watchlists', data);
export const updateWatchlist = (id, data) => api.put(`/watchlists/${id}`, data);
export const deleteWatchlist = (id) => api.delete(`/watchlists/${id}`);

// Alerts
export const getAlerts = () => api.get('/alerts');
export const createAlert = (data) => api.post('/alerts', data);
export const deleteAlert = (id) => api.delete(`/alerts/${id}`);

// Notifications
export const getNotifications = () => api.get('/notifications');
export const markNotificationRead = (id) => api.put(`/notifications/${id}/read`);

// Auth
export const login = (credentials) => api.post('/auth/login', credentials);
export const register = (userData) => api.post('/auth/register', userData);
export const getMe = () => api.get('/auth/me');

export default api;
