import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Dashboard & System
export const getDashboardSummary = () => api.get('/dashboard/summary');
export const getSystemStatus = () => api.get('/dashboard/status');
export const getUniverseStatus = () => api.get('/stocks/universe/status');
export const getMarketIndices = () => api.get('/market/indices');
export const getMarketQuotes = () => api.get('/market/quotes');

// Stocks
export const getStocks = (params = {}) => api.get('/stocks', { params });
export const getStockBySymbol = (symbol) => api.get(`/stocks/${symbol}`);
export const getStocksByCategory = (category) => api.get(`/stocks/category/${category}`);
export const searchStocks = (q) => api.get('/stocks/search', { params: { q } });
export const addStock = (stockData) => api.post('/stocks', stockData);
export const verifyUniverse = () => api.post('/stocks/universe/verify');

// Options
export const getStraddleScanner = (params = {}) => api.get('/options/scanner/straddles', { params });
export const getExpiryStatus = () => api.get('/options/expiry/status');
export const getOptionChain = (symbol, expiry) => api.get(`/options/${symbol}/chain`, { params: { expiry } });
export const getExpiries = (symbol) => api.get(`/options/${symbol}/expiries`);
export const getOptionSummary = (symbol) => api.get(`/options/${symbol}`);

// Corporate Events
export const getEvents = (params = {}) => api.get('/events', { params });
export const getUpcomingEvents = (limit = 20) => api.get('/events/upcoming', { params: { limit } });
export const getEventsBySymbol = (symbol) => api.get(`/events/${symbol}`);
export const createEvent = (data) => api.post('/events', data);
export const updateEvent = (id, data) => api.put(`/events/${id}`, data);
export const deleteEvent = (id) => api.delete(`/events/${id}`);
export const triggerEventSync = () => api.post('/events/sync');
export const getEventAuditReport = () => api.get('/events/audit');

// News
export const getNews = (params = {}) => api.get('/news', { params });
export const getImportantNews = () => api.get('/news/important');
export const getNewsBySymbol = (symbol) => api.get(`/news/${symbol}`);

// Announcements
export const getAnnouncements = (params = {}) => api.get('/announcements', { params });
export const getAnnouncementsBySymbol = (symbol) => api.get(`/announcements/${symbol}`);
export const createAnnouncement = (data) => api.post('/announcements', data);

// Alerts
export const getAlerts = () => api.get('/alerts');
export const createAlert = (data) => api.post('/alerts', data);
export const deleteAlert = (id) => api.delete(`/alerts/${id}`);

// Notifications
export const getNotifications = () => api.get('/notifications');
export const markNotificationRead = (id) => api.put(`/notifications/${id}/read`);

export default api;
