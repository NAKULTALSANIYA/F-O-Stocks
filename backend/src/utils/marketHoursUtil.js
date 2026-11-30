/**
 * Market Hours Utility for Indian Stock Exchanges (NSE / BSE)
 * Standard Operating Hours:
 * - Monday to Friday (Trading Days 1-5)
 * - Pre-Open Session: 09:00 AM - 09:15 AM IST
 * - Regular Trading: 09:15 AM - 03:30 PM IST (09:15 - 15:30)
 * - Post-Close Session: 03:40 PM - 04:00 PM IST
 * - Closed on Weekends (Saturday & Sunday) and Official Exchange Holidays
 */

// Official NSE Trading Holidays for 2026 (YYYY-MM-DD)
const NSE_HOLIDAYS_2026 = new Set([
  '2026-01-26', // Republic Day
  '2026-03-03', // Holi
  '2026-03-20', // Id-Ul-Fitr (Ramzan Id)
  '2026-03-27', // Ram Navami
  '2026-04-03', // Good Friday
  '2026-04-14', // Dr. Baba Saheb Ambedkar Jayanti
  '2026-05-01', // Maharashtra Day
  '2026-05-27', // Bakri Id
  '2026-06-26', // Muharram
  '2026-08-15', // Independence Day
  '2026-09-04', // Milad-un-Nabi
  '2026-10-02', // Mahatma Gandhi Jayanti
  '2026-10-20', // Dussehra
  '2026-11-08', // Diwali (Laxmi Pujan - Muhurat Trading only)
  '2026-11-10', // Diwali Balipratipada
  '2026-11-24', // Gurunanak Jayanti
  '2026-12-25', // Christmas
]);

class MarketHoursUtil {
  /**
   * Get current time converted to Indian Standard Time (IST - UTC+5:30)
   * @param {Date} [date]
   * @returns {{ istDate: Date, dateStr: string, timeStr: string, hours: number, minutes: number, dayOfWeek: number }}
   */
  getISTTime(date = new Date()) {
    const utcMs = date.getTime() + (date.getTimezoneOffset() * 60000);
    const istMs = utcMs + (5.5 * 3600000); // +5 hours 30 minutes
    const istDate = new Date(istMs);

    const year = istDate.getFullYear();
    const month = String(istDate.getMonth() + 1).padStart(2, '0');
    const day = String(istDate.getDate()).padStart(2, '0');
    const hours = istDate.getHours();
    const minutes = istDate.getMinutes();
    const seconds = istDate.getSeconds();

    const dateStr = `${year}-${month}-${day}`;
    const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const dayOfWeek = istDate.getDay(); // 0 = Sunday, 6 = Saturday

    return {
      istDate,
      dateStr,
      timeStr,
      hours,
      minutes,
      dayOfWeek,
      totalMinutes: (hours * 60) + minutes,
    };
  }

  /**
   * Check if the market is currently in active regular trading session (09:15 - 15:30 IST)
   * @param {Date} [date]
   * @returns {boolean}
   */
  isMarketOpen(date = new Date()) {
    // Force bypass for testing or local simulation if configured
    if (process.env.FORCE_MARKET_OPEN === 'true') {
      return true;
    }

    const { dateStr, dayOfWeek, totalMinutes } = this.getISTTime(date);

    // 1. Weekend check (Saturday = 6, Sunday = 0)
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return false;
    }

    // 2. Official Exchange Holiday check
    if (NSE_HOLIDAYS_2026.has(dateStr)) {
      return false;
    }

    // 3. Regular Trading Hours: 09:15 AM to 03:30 PM (15:30)
    // 09:15 = (9 * 60) + 15 = 555 minutes
    // 15:30 = (15 * 60) + 30 = 930 minutes
    return totalMinutes >= 555 && totalMinutes < 930;
  }

  /**
   * Check if current time is in pre-market session (09:00 - 09:15 IST)
   * @param {Date} [date]
   * @returns {boolean}
   */
  isPreMarket(date = new Date()) {
    const { dateStr, dayOfWeek, totalMinutes } = this.getISTTime(date);
    if (dayOfWeek === 0 || dayOfWeek === 6 || NSE_HOLIDAYS_2026.has(dateStr)) {
      return false;
    }
    // 09:00 = 540 min, 09:15 = 555 min
    return totalMinutes >= 540 && totalMinutes < 555;
  }

  /**
   * Return comprehensive market session status
   * @param {Date} [date]
   * @returns {Object}
   */
  getMarketStatus(date = new Date()) {
    const { istDate, dateStr, timeStr, hours, minutes, dayOfWeek, totalMinutes } = this.getISTTime(date);
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = NSE_HOLIDAYS_2026.has(dateStr);
    const isOpen = this.isMarketOpen(date);
    const isPreMarket = this.isPreMarket(date);

    let session = 'CLOSED';
    let statusMessage = 'Market Closed';

    if (isOpen) {
      session = 'REGULAR_TRADING';
      statusMessage = 'Regular Trading Session Active (09:15 - 15:30 IST)';
    } else if (isPreMarket) {
      session = 'PRE_MARKET';
      statusMessage = 'Pre-Market Order Collection Session (09:00 - 09:15 IST)';
    } else if (isWeekend) {
      statusMessage = `Weekend Closure (${dayOfWeek === 6 ? 'Saturday' : 'Sunday'})`;
    } else if (isHoliday) {
      statusMessage = 'NSE Official Exchange Holiday';
    } else if (totalMinutes < 540) {
      statusMessage = 'Pre-Session Standby (Opens at 09:15 AM IST)';
    } else {
      statusMessage = 'Post-Market Closed (Trading ended at 03:30 PM IST)';
    }

    // Calculate time until next session open or close
    let nextEvent = '';
    let minutesToEvent = 0;

    if (isOpen) {
      minutesToEvent = 930 - totalMinutes;
      const h = Math.floor(minutesToEvent / 60);
      const m = minutesToEvent % 60;
      nextEvent = `Closes in ${h}h ${m}m (at 15:30 IST)`;
    } else if (isPreMarket) {
      minutesToEvent = 555 - totalMinutes;
      nextEvent = `Opens in ${minutesToEvent} minutes (at 09:15 IST)`;
    } else {
      // Find next trading day 09:15
      nextEvent = 'Next regular session: 09:15 AM IST (Next Business Day)';
    }

    return {
      isOpen,
      isPreMarket,
      session,
      statusMessage,
      nextEvent,
      isWeekend,
      isHoliday,
      exchange: 'NSE / BSE',
      timezone: 'Asia/Kolkata (IST, UTC+5:30)',
      currentTimeIST: `${dateStr} ${timeStr} IST`,
      forcedMode: process.env.FORCE_MARKET_OPEN === 'true',
    };
  }

  /**
   * Recommend optimal cache TTL based on market state
   * @param {'OPTION_CHAIN' | 'QUOTE' | 'INDICES' | 'METADATA'} type
   * @param {Date} [date]
   * @returns {number} TTL in seconds
   */
  getOptimalTTL(type, date = new Date()) {
    const isOpen = this.isMarketOpen(date);

    switch (type) {
      case 'OPTION_CHAIN':
        // 20 seconds during live market; 10 minutes when market is closed
        return isOpen ? 20 : 600;
      case 'QUOTE':
      case 'INDICES':
        // 15 seconds during live market; 10 minutes when closed
        return isOpen ? 15 : 600;
      case 'METADATA':
      case 'EXPIRIES':
        // Expiries and corporate metadata change infrequently
        return 3600;
      default:
        return isOpen ? 30 : 600;
    }
  }
}

module.exports = new MarketHoursUtil();
