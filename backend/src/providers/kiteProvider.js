const BaseMarketDataProvider = require('./baseProvider');
const axios = require('axios');

class KiteConnectDataProvider extends BaseMarketDataProvider {
  constructor(apiKey, accessToken) {
    super('Zerodha Kite Connect');
    this.apiKey = apiKey || process.env.KITE_API_KEY;
    this.accessToken = accessToken || process.env.KITE_ACCESS_TOKEN;
    this.baseUrl = 'https://api.kite.trade';
  }

  isConfigured() {
    return Boolean(this.apiKey && this.accessToken);
  }

  async testConnection() {
    if (!this.isConfigured()) {
      return {
        connected: false,
        mode: 'NOT_CONFIGURED',
        message: 'Zerodha Kite Connect credentials missing (KITE_API_KEY, KITE_ACCESS_TOKEN)',
      };
    }
    try {
      const start = Date.now();
      const res = await axios.get(`${this.baseUrl}/user/profile`, {
        headers: {
          'X-Kite-Version': '3',
          Authorization: `token ${this.apiKey}:${this.accessToken}`,
        },
        timeout: 4000,
      });
      return {
        connected: true,
        mode: 'LIVE_CONNECTED',
        user: res.data?.data?.user_name,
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

module.exports = KiteConnectDataProvider;
