const BaseMarketDataProvider = require('./baseProvider');
const axios = require('axios');

class DhanDataProvider extends BaseMarketDataProvider {
  constructor(clientId, accessToken) {
    super('Dhan HQ API');
    this.clientId = clientId || process.env.DHAN_CLIENT_ID;
    this.accessToken = accessToken || process.env.DHAN_ACCESS_TOKEN;
    this.baseUrl = 'https://api.dhan.co/v2';
  }

  isConfigured() {
    return Boolean(this.clientId && this.accessToken);
  }

  async testConnection() {
    if (!this.isConfigured()) {
      return {
        connected: false,
        mode: 'NOT_CONFIGURED',
        message: 'Dhan credentials missing in environment (DHAN_CLIENT_ID, DHAN_ACCESS_TOKEN)',
      };
    }
    try {
      const start = Date.now();
      const res = await axios.get(`${this.baseUrl}/fundlimit`, {
        headers: {
          'client-id': this.clientId,
          'access-token': this.accessToken,
        },
        timeout: 4000,
      });
      return {
        connected: true,
        mode: 'LIVE_CONNECTED',
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return {
        connected: false,
        mode: 'ERROR',
        message: err.response?.data?.message || err.message,
      };
    }
  }
}

module.exports = DhanDataProvider;
