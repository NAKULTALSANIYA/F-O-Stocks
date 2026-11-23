const MockVerifiedDataProvider = require('./mockVerifiedProvider');
const UpstoxDataProvider = require('./upstoxProvider');
const KiteConnectDataProvider = require('./kiteProvider');
const DhanDataProvider = require('./dhanProvider');

class ProviderManager {
  constructor() {
    this.mockProvider = new MockVerifiedDataProvider();
    this.upstoxProvider = new UpstoxDataProvider();
    this.kiteProvider = new KiteConnectDataProvider();
    this.dhanProvider = new DhanDataProvider();
    this.activeProviderName = process.env.ACTIVE_MARKET_PROVIDER || 'DEMO_FALLBACK';
  }

  getActiveProvider() {
    if (this.activeProviderName === 'UPSTOX' && this.upstoxProvider.isConfigured()) {
      return this.upstoxProvider;
    }
    if (this.activeProviderName === 'KITE' && this.kiteProvider.isConfigured()) {
      return this.kiteProvider;
    }
    if (this.activeProviderName === 'DHAN' && this.dhanProvider.isConfigured()) {
      return this.dhanProvider;
    }
    return this.mockProvider;
  }

  async getProviderStatus() {
    const active = this.getActiveProvider();
    const isLive = active !== this.mockProvider;

    return {
      activeProvider: active.name,
      isLiveConnected: isLive,
      statusBadge: isLive ? 'LIVE CONNECTED' : 'DEMO MODE (Authentic Verified Seed Feed)',
      configuredProviders: {
        upstox: this.upstoxProvider.isConfigured(),
        zerodhaKite: this.kiteProvider.isConfigured(),
        dhan: this.dhanProvider.isConfigured(),
        builtinVerified: true,
      },
      exchangeNotice: 'NSE F&O derivative contracts updated with standard Thursday monthly expiries and AMFI semiannual market-cap boundaries.',
      lastCheck: new Date(),
    };
  }
}

const providerManager = new ProviderManager();
module.exports = providerManager;
