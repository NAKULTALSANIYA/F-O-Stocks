/**
 * High-Performance In-Memory TTL Cache Service
 * Provides sub-millisecond retrieval, domain-specific TTLs, automatic stale entry eviction,
 * and hit/miss telemetry for option chains, live quotes, and stock metadata.
 */

class CacheService {
  constructor() {
    this.store = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0,
    };

    // Auto-cleanup stale entries every 60 seconds to keep memory lean
    this.cleanupInterval = setInterval(() => {
      this.evictExpired();
    }, 60000);

    // Prevent interval from holding process open in test environments
    if (this.cleanupInterval.unref) {
      this.cleanupInterval.unref();
    }
  }

  /**
   * Set a key-value pair with TTL in seconds
   * @param {string} key
   * @param {*} value
   * @param {number} [ttlSeconds=30]
   */
  set(key, value, ttlSeconds = 30) {
    if (!key) return;
    const expiresAt = Date.now() + (ttlSeconds * 1000);
    this.store.set(key, {
      value,
      expiresAt,
      createdAt: Date.now(),
      ttlSeconds,
    });
    this.stats.sets++;
  }

  /**
   * Retrieve a cached value by key
   * @param {string} key
   * @returns {*|null}
   */
  get(key) {
    if (!key || !this.store.has(key)) {
      this.stats.misses++;
      return null;
    }

    const item = this.store.get(key);
    if (Date.now() > item.expiresAt) {
      // Entry expired
      this.store.delete(key);
      this.stats.evictions++;
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return item.value;
  }

  /**
   * Check if a valid (non-expired) key exists
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    if (!key || !this.store.has(key)) return false;
    const item = this.store.get(key);
    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      this.stats.evictions++;
      return false;
    }
    return true;
  }

  /**
   * Delete a key
   * @param {string} key
   * @returns {boolean}
   */
  del(key) {
    if (this.store.delete(key)) {
      this.stats.deletes++;
      return true;
    }
    return false;
  }

  /**
   * Delete all keys matching a prefix or regex pattern
   * Example: delPattern('chain:*')
   * @param {string|RegExp} pattern
   * @returns {number} count of deleted keys
   */
  delPattern(pattern) {
    let deleted = 0;
    const isRegex = pattern instanceof RegExp;
    const regex = isRegex ? pattern : new RegExp('^' + pattern.replace(/\*/g, '.*'));

    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.store.delete(key);
        deleted++;
      }
    }

    this.stats.deletes += deleted;
    return deleted;
  }

  /**
   * Cache wrapper: returns cached value or executes fetchFn, caches result, and returns it
   * @param {string} key
   * @param {number} ttlSeconds
   * @param {Function} fetchFn
   * @returns {Promise<*>}
   */
  async wrap(key, ttlSeconds, fetchFn) {
    const cached = this.get(key);
    if (cached !== null) {
      return cached;
    }

    const fresh = await fetchFn();
    if (fresh !== null && fresh !== undefined) {
      this.set(key, fresh, ttlSeconds);
    }
    return fresh;
  }

  /**
   * Periodic eviction of all expired items
   */
  evictExpired() {
    const now = Date.now();
    let evicted = 0;
    for (const [key, item] of this.store.entries()) {
      if (now > item.expiresAt) {
        this.store.delete(key);
        evicted++;
      }
    }
    this.stats.evictions += evicted;
    return evicted;
  }

  /**
   * Flush all items in cache
   */
  flush() {
    const count = this.store.size;
    this.store.clear();
    return count;
  }

  /**
   * Get telemetry and performance stats
   */
  getStats() {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRatio = totalRequests > 0 ? Number(((this.stats.hits / totalRequests) * 100).toFixed(2)) : 0;

    return {
      activeKeysCount: this.store.size,
      totalRequests,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRatioPct: hitRatio,
      totalSets: this.stats.sets,
      totalEvictions: this.stats.evictions,
      totalDeletes: this.stats.deletes,
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  /**
   * Cleanup timer when shutting down
   */
  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    this.store.clear();
  }
}

module.exports = new CacheService();
