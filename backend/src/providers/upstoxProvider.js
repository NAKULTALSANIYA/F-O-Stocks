const BaseMarketDataProvider = require('./baseProvider');
const axios = require('axios');

class UpstoxDataProvider extends BaseMarketDataProvider {
  constructor(apiKey, apiSecret, accessToken) {
    super('Upstox API v2');
    this.apiKey = apiKey || process.env.UPSTOX_API_KEY;
    this.apiSecret = apiSecret || process.env.UPSTOX_API_SECRET;
    this.accessToken = accessToken || process.env.UPSTOX_ACCESS_TOKEN;
    this.baseUrl = 'https://api.upstox.com/v2';
  }

  isConfigured() {
    return Boolean(this.apiKey && this.accessToken);
  }

  async testConnection() {
    if (!this.isConfigured()) {
      return {
        connected: false,
        mode: 'NOT_CONFIGURED',
        message: 'Upstox credentials missing in environment (UPSTOX_API_KEY, UPSTOX_ACCESS_TOKEN)',
      };
    }
    try {
      const start = Date.now();
      const res = await axios.get(`${this.baseUrl}/user/profile`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          Accept: 'application/json',
        },
        timeout: 4000,
      });
      return {
        connected: true,
        mode: 'LIVE_CONNECTED',
        user: res.data?.data?.user_name || 'Authenticated',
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

  async getFOStocks() {
    if (!this.isConfigured()) return null;
    // Integration logic for Upstox master contract instruments
    return null;
  }

  async getOptionChain(symbol, expiryDate) {
    if (!this.isConfigured()) return null;
    // Integration endpoint for Upstox /option/chain
    return null;
  }
}

module.exports = UpstoxDataProvider;
