// Abstract Base Provider Interface for Market Data
class BaseMarketDataProvider {
  constructor(name) {
    this.name = name;
  }

  async testConnection() {
    throw new Error('Method testConnection() must be implemented');
  }

  async getFOStocks() {
    throw new Error('Method getFOStocks() must be implemented');
  }

  async getOptionChain(symbol, expiryDate) {
    throw new Error('Method getOptionChain() must be implemented');
  }

  async getExpiries(symbol) {
    throw new Error('Method getExpiries() must be implemented');
  }

  async getQuotes(symbols) {
    throw new Error('Method getQuotes() must be implemented');
  }
}

module.exports = BaseMarketDataProvider;
