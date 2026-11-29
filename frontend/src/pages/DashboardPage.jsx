import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Layers,
  Calendar,
  Flame,
  Clock,
  ArrowUpRight,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  Activity,
  BarChart2,
  PieChart,
  Megaphone,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { getDashboardSummary } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LoadingSpinner } from '../components/Common/LoadingSpinner';
import { PriceChange } from '../components/Common/PriceChange';
import { MarketCapBadge, VerificationBadge, ImpactBadge, SentimentBadge } from '../components/Common/StockBadge';

export const DashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Tab switchers
  const [marketTab, setMarketTab] = useState('gainers'); // 'gainers', 'losers', 'volume', 'oi'
  const [eventTab, setEventTab] = useState('all'); // 'all', 'results', 'dividends', 'boardMeets'

  const { latestTicks, liveIndices } = useSocket();
  const nifty = liveIndices?.nifty50 || data?.indices?.nifty50;
  const sensex = liveIndices?.sensex || data?.indices?.sensex;

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await getDashboardSummary();
        setData(res.data.data);
      } catch (err) {
        setError(err.message || 'Failed to load dashboard intelligence');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner text="Connecting to NSE Options Research Engine..." />;
  if (error || !data) {
    return (
      <div className="p-6 rounded-lg bg-[#FF5364]/10 border border-[#FF5364]/30 text-[#FF5364] text-xs">
        <h3 className="font-bold text-sm mb-1">Failed to Connect to Terminal Service</h3>
        <p>{error || 'An unexpected error occurred while compiling market dashboard data.'}</p>
      </div>
    );
  }

  const { summaryCards, sections, systemStatus } = data;

  // Calculate Market Breadth (Advances vs Declines among F&O universe)
  const allStocks = sections.allStocks || sections.recentlyUpdatedStocks || [];
  const advances = allStocks.filter(s => (latestTicks[s.symbol]?.pChange ?? s.pChange) >= 0).length;
  const declines = allStocks.filter(s => (latestTicks[s.symbol]?.pChange ?? s.pChange) < 0).length;
  const totalTracked = allStocks.length || 1;
  const advancePercent = Math.round((advances / totalTracked) * 100);

  // Formatted date string
  const currentDateStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Benchmark mini series data for sparkline charts
  const niftyPrice = Number(nifty?.price || 25450.90);
  const niftyChange = Number(nifty?.change || -349.70);
  const niftyBase = niftyPrice - niftyChange;

  const niftySparkline = [
    { time: '09:15', value: Number((niftyBase).toFixed(2)) },
    { time: '10:00', value: Number((niftyBase + niftyChange * 0.2).toFixed(2)) },
    { time: '11:00', value: Number((niftyBase + niftyChange * 0.45).toFixed(2)) },
    { time: '12:00', value: Number((niftyBase + niftyChange * 0.35).toFixed(2)) },
    { time: '13:00', value: Number((niftyBase + niftyChange * 0.7).toFixed(2)) },
    { time: '14:00', value: Number((niftyBase + niftyChange * 0.85).toFixed(2)) },
    { time: '15:30', value: niftyPrice },
  ];

  const sensexPrice = Number(sensex?.price || 82639.69);
  const sensexChange = Number(sensex?.change || -1280.02);
  const sensexBase = sensexPrice - sensexChange;

  const sensexSparkline = [
    { time: '09:15', value: Number((sensexBase).toFixed(2)) },
    { time: '10:00', value: Number((sensexBase + sensexChange * 0.18).toFixed(2)) },
    { time: '11:00', value: Number((sensexBase + sensexChange * 0.4).toFixed(2)) },
    { time: '12:00', value: Number((sensexBase + sensexChange * 0.3).toFixed(2)) },
    { time: '13:00', value: Number((sensexBase + sensexChange * 0.65).toFixed(2)) },
    { time: '14:00', value: Number((sensexBase + sensexChange * 0.82).toFixed(2)) },
    { time: '15:30', value: sensexPrice },
  ];

  // Helper for Days Remaining calculation
  const getDaysRemaining = (targetDate) => {
    const now = new Date();
    const eventD = new Date(targetDate);
    const diffTime = eventD - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  };

  // Combine & filter events for Timeline
  const allUpcomingEvents = [
    ...sections.upcomingResults.map(e => ({ ...e, type: 'Results' })),
    ...sections.upcomingDividends.map(e => ({ ...e, type: 'Dividend' })),
    ...sections.upcomingBoardMeetings.map(e => ({ ...e, type: 'Board Meeting' })),
  ].sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));

  const filteredTimelineEvents = allUpcomingEvents.filter(ev => {
    if (eventTab === 'results') return ev.type === 'Results';
    if (eventTab === 'dividends') return ev.type === 'Dividend';
    if (eventTab === 'boardMeets') return ev.type === 'Board Meeting';
    return true;
  });

  return (
    <div className="space-y-5">
      {/* ================= SECTION 1: WELCOME & MARKET HEADER ================= */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Market Intelligence
            </h1>
            <span className="w-2 h-2 rounded-full bg-[#00C087] live-pulse"></span>
          </div>
          <p className="text-xs text-[#94A3B8] mt-1 font-medium">
            Your complete NSE stock options research terminal. Real-time derivative monitoring, verified corporate disclosures, and option Greeks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="bg-[#080D17] border border-[#223148] px-3 py-1.5 rounded text-[#94A3B8] font-mono-nums flex items-center space-x-2">
            <Clock className="w-3.5 h-3.5 text-[#4F8CFF]" />
            <span>{currentDateStr}</span>
            <span className="text-[#223148]">|</span>
            <span className="text-white font-semibold">
              {systemStatus?.marketSession?.marketStatus || 'Market Active'}
            </span>
          </div>

          <div className="bg-[#080D17] border border-[#223148] px-3 py-1.5 rounded text-[#94A3B8] font-mono-nums flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00C087]"></span>
            <span>Sync: <strong className="text-white font-normal">Real-time Live</strong></span>
          </div>
        </div>
      </div>

      {/* ================= SECTION 2: KPI METRIC CARDS ================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* KPI 1: Total F&O Stocks */}
        <Link
          to="/stocks"
          className="bg-[#111C2C] border border-[#223148] hover:border-[#4F8CFF]/50 p-3.5 rounded-lg transition group"
        >
          <div className="flex items-center justify-between text-[#94A3B8] text-[11px] font-semibold mb-1 uppercase tracking-wider font-mono">
            <span>Total F&O</span>
            <Layers className="w-3.5 h-3.5 text-[#4F8CFF]" />
          </div>
          <div className="text-2xl font-bold text-white font-mono-nums">
            {summaryCards.totalFOStocks}
          </div>
          <div className="text-[10px] text-[#94A3B8] mt-1 flex items-center justify-between font-mono">
            <span>Eligible Underlyings</span>
            <span className="text-[#00C087] font-semibold">100% Listed</span>
          </div>
        </Link>

        {/* KPI 2: Large Cap */}
        <Link
          to="/stocks/large-cap"
          className="bg-[#111C2C] border border-[#223148] hover:border-[#4F8CFF]/50 p-3.5 rounded-lg transition group"
        >
          <div className="flex items-center justify-between text-[#94A3B8] text-[11px] font-semibold mb-1 uppercase tracking-wider font-mono">
            <span>Large Cap</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#4F8CFF]"></span>
          </div>
          <div className="text-2xl font-bold text-white font-mono-nums">
            {summaryCards.largeCapFOStocks}
          </div>
          <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">
            AMFI Top 100 Leaders
          </div>
        </Link>

        {/* KPI 3: Mid Cap */}
        <Link
          to="/stocks/mid-cap"
          className="bg-[#111C2C] border border-[#223148] hover:border-[#4F8CFF]/50 p-3.5 rounded-lg transition group"
        >
          <div className="flex items-center justify-between text-[#94A3B8] text-[11px] font-semibold mb-1 uppercase tracking-wider font-mono">
            <span>Mid Cap</span>
            <span className="w-1.5 h-1.5 rounded-full bg-purple-400"></span>
          </div>
          <div className="text-2xl font-bold text-white font-mono-nums">
            {summaryCards.midCapFOStocks}
          </div>
          <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">
            AMFI Rank 101–250
          </div>
        </Link>

        {/* KPI 4: Small Cap */}
        <Link
          to="/stocks/small-cap"
          className="bg-[#111C2C] border border-[#223148] hover:border-[#4F8CFF]/50 p-3.5 rounded-lg transition group"
        >
          <div className="flex items-center justify-between text-[#94A3B8] text-[11px] font-semibold mb-1 uppercase tracking-wider font-mono">
            <span>Small Cap</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#F5B942]"></span>
          </div>
          <div className="text-2xl font-bold text-white font-mono-nums">
            {summaryCards.smallCapFOStocks}
          </div>
          <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">
            F&O Eligible 251+
          </div>
        </Link>

        {/* KPI 5: Upcoming Events */}
        <Link
          to="/calendar"
          className="bg-[#111C2C] border border-[#223148] hover:border-[#00C087]/50 p-3.5 rounded-lg transition group"
        >
          <div className="flex items-center justify-between text-[#94A3B8] text-[11px] font-semibold mb-1 uppercase tracking-wider font-mono">
            <span>Upcoming Events</span>
            <Calendar className="w-3.5 h-3.5 text-[#00C087]" />
          </div>
          <div className="text-2xl font-bold text-[#00C087] font-mono-nums">
            {summaryCards.upcomingEventsCount}
          </div>
          <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">
            Results & Dividends
          </div>
        </Link>

        {/* KPI 6: High-Impact Disclosures */}
        <Link
          to="/news"
          className="bg-[#111C2C] border border-[#223148] hover:border-[#FF5364]/50 p-3.5 rounded-lg transition group"
        >
          <div className="flex items-center justify-between text-[#94A3B8] text-[11px] font-semibold mb-1 uppercase tracking-wider font-mono">
            <span>High Impact</span>
            <Flame className="w-3.5 h-3.5 text-[#FF5364]" />
          </div>
          <div className="text-2xl font-bold text-[#FF5364] font-mono-nums">
            {summaryCards.highImpactNewsCount}
          </div>
          <div className="text-[10px] text-[#94A3B8] mt-1 font-mono">
            Regulatory & Orders
          </div>
        </Link>
      </div>

      {/* ================= SECTION 3: MARKET OVERVIEW & BREADTH ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Benchmark 1: NIFTY 50 Mini Card */}
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider font-mono">
                Benchmark Index
              </span>
              <h3 className="text-base font-bold text-white font-mono-nums">NIFTY 50</h3>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-white font-mono-nums">
                {Number(nifty?.price || 25450.90).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <div className={`text-[11px] font-semibold font-mono-nums ${Number(nifty?.pChange || 0) >= 0 ? 'text-[#00C087]' : 'text-[#FF5364]'}`}>
                {Number(nifty?.change || 0) >= 0 ? '+' : ''}{Number(nifty?.change || 0).toFixed(2)} ({Number(nifty?.pChange || 0) >= 0 ? '+' : ''}{Number(nifty?.pChange || 0).toFixed(2)}%)
              </div>
            </div>
          </div>

          <div className="h-16 w-full -mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={niftySparkline}>
                <defs>
                  <linearGradient id="niftyGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00C087" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00C087" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="value" stroke="#00C087" strokeWidth={1.5} fill="url(#niftyGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Benchmark 2: SENSEX Mini Card */}
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider font-mono">
                BSE Benchmark
              </span>
              <h3 className="text-base font-bold text-white font-mono-nums">SENSEX</h3>
            </div>
            <div className="text-right">
              <span className="text-sm font-bold text-white font-mono-nums">
                {Number(sensex?.price || 82639.69).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <div className={`text-[11px] font-semibold font-mono-nums ${Number(sensex?.pChange || 0) >= 0 ? 'text-[#00C087]' : 'text-[#FF5364]'}`}>
                {Number(sensex?.change || 0) >= 0 ? '+' : ''}{Number(sensex?.change || 0).toFixed(2)} ({Number(sensex?.pChange || 0) >= 0 ? '+' : ''}{Number(sensex?.pChange || 0).toFixed(2)}%)
              </div>
            </div>
          </div>

          <div className="h-16 w-full -mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sensexSparkline}>
                <defs>
                  <linearGradient id="sensexGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4F8CFF" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4F8CFF" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="value" stroke="#4F8CFF" strokeWidth={1.5} fill="url(#sensexGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Market Breadth Card */}
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider font-mono">
                F&O Market Breadth
              </span>
              <span className="text-[11px] font-bold font-mono-nums text-white">
                {advances} Adv / {declines} Dec
              </span>
            </div>

            {/* Advance / Decline Bar */}
            <div className="w-full h-2.5 bg-[#FF5364]/40 rounded-full overflow-hidden flex my-2 border border-[#223148]">
              <div
                className="h-full bg-[#00C087]"
                style={{ width: `${advancePercent}%` }}
                title={`${advancePercent}% Advances`}
              ></div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#94A3B8] font-mono-nums pt-1">
            <span className="text-[#00C087] font-semibold">{advancePercent}% Advances</span>
            <span className="text-[#FF5364] font-semibold">{100 - advancePercent}% Declines</span>
          </div>
        </div>
      </div>

      {/* ================= SECTION 4 & 5: CORPORATE EVENTS TIMELINE vs MOVERS ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Upcoming Corporate Events Timeline */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#223148] pb-3 mb-3">
              <div>
                <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[#4F8CFF]" />
                  <span>Corporate Intelligence Timeline</span>
                </h2>
                <p className="text-[11px] text-[#94A3B8] mt-0.5">
                  Verified schedule of earnings results, board meetings, and dividend declarations
                </p>
              </div>

              {/* Sub tabs */}
              <div className="flex items-center space-x-1 bg-[#080D17] p-1 rounded border border-[#223148] text-xs">
                <button
                  onClick={() => setEventTab('all')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                    eventTab === 'all' ? 'bg-[#4F8CFF] text-white' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  All ({allUpcomingEvents.length})
                </button>
                <button
                  onClick={() => setEventTab('results')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                    eventTab === 'results' ? 'bg-[#4F8CFF] text-white' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  Results
                </button>
                <button
                  onClick={() => setEventTab('dividends')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                    eventTab === 'dividends' ? 'bg-[#4F8CFF] text-white' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  Dividends
                </button>
                <button
                  onClick={() => setEventTab('boardMeets')}
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition ${
                    eventTab === 'boardMeets' ? 'bg-[#4F8CFF] text-white' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  Board Meets
                </button>
              </div>
            </div>

            {/* Timeline Stream */}
            <div className="divide-y divide-[#223148]/60">
              {filteredTimelineEvents.slice(0, 5).map((ev) => (
                <div
                  key={ev._id || ev.title}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#152236]/40 px-2 rounded transition"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center space-x-2">
                      <Link
                        to={`/stocks/${ev.symbol}`}
                        className="font-bold text-xs text-[#4F8CFF] hover:underline"
                      >
                        {ev.symbol}
                      </Link>
                      <span className="text-[11px] text-white font-medium truncate max-w-xs">
                        {ev.companyName}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#080D17] border border-[#223148] text-[#94A3B8] font-mono">
                        {ev.type}
                      </span>
                      <VerificationBadge status={ev.verificationStatus} />
                    </div>

                    <h4 className="text-xs text-[#F1F5F9] font-medium leading-snug">
                      {ev.title}
                    </h4>
                    <p className="text-[11px] text-[#94A3B8] line-clamp-1">
                      {ev.description}
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <span className="text-xs font-mono font-bold text-[#00C087] block">
                      {new Date(ev.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                    <span className="text-[10px] font-mono font-semibold text-[#F5B942] bg-[#F5B942]/10 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                      {getDaysRemaining(ev.eventDate)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-2.5 border-t border-[#223148] text-right">
              <Link
                to="/calendar"
                className="text-xs text-[#4F8CFF] hover:text-[#3B7BF6] inline-flex items-center font-semibold"
              >
                <span>Open Full Corporate Events Calendar</span>
                <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </Link>
            </div>
          </div>

          {/* Section: Important News Feed */}
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
            <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#223148]">
              <div className="flex items-center space-x-2">
                <Megaphone className="w-3.5 h-3.5 text-[#00C087]" />
                <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Financial News & Order Disclosures
                </h2>
              </div>
              <Link to="/news" className="text-xs text-[#4F8CFF] hover:underline flex items-center font-medium">
                <span>View All News</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sections.latestNews.slice(0, 4).map((news) => (
                <div
                  key={news._id || news.headline}
                  className="p-3 rounded-lg bg-[#080D17] border border-[#223148] hover:border-[#4F8CFF]/40 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <Link to={`/stocks/${news.symbol}`} className="font-bold text-xs text-[#4F8CFF] hover:underline">
                        {news.symbol}
                      </Link>
                      <div className="flex items-center space-x-1">
                        <ImpactBadge impact={news.impact} />
                        <SentimentBadge sentiment={news.sentiment} />
                      </div>
                    </div>

                    <h3 className="text-xs font-semibold text-white leading-snug line-clamp-2 mb-1">
                      {news.headline}
                    </h3>
                    <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">
                      {news.summary}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-[#223148]/60 flex items-center justify-between text-[10px] text-[#94A3B8] font-mono">
                    <span>{news.publisher} • {new Date(news.publishedAt).toLocaleDateString('en-IN')}</span>
                    <a
                      href={news.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#4F8CFF] hover:underline inline-flex items-center"
                    >
                      <span>Read</span>
                      <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: F&O Market Overview & Movers */}
        <div className="space-y-4">
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
            {/* Header Tabs */}
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#223148]">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                F&O Market Movers
              </span>

              <div className="flex items-center space-x-1 bg-[#080D17] p-0.5 rounded border border-[#223148] text-[10px]">
                <button
                  onClick={() => setMarketTab('gainers')}
                  className={`px-2 py-0.5 rounded font-medium ${
                    marketTab === 'gainers' ? 'bg-[#00C087]/20 text-[#00C087] font-bold' : 'text-[#94A3B8]'
                  }`}
                >
                  Gainers
                </button>
                <button
                  onClick={() => setMarketTab('losers')}
                  className={`px-2 py-0.5 rounded font-medium ${
                    marketTab === 'losers' ? 'bg-[#FF5364]/20 text-[#FF5364] font-bold' : 'text-[#94A3B8]'
                  }`}
                >
                  Losers
                </button>
                <button
                  onClick={() => setMarketTab('oi')}
                  className={`px-2 py-0.5 rounded font-medium ${
                    marketTab === 'oi' ? 'bg-[#4F8CFF]/20 text-[#4F8CFF] font-bold' : 'text-[#94A3B8]'
                  }`}
                >
                  Top OI
                </button>
              </div>
            </div>

            {/* List */}
            <div className="divide-y divide-[#223148]/60">
              {(marketTab === 'gainers'
                ? sections.topGainers
                : marketTab === 'losers'
                ? sections.topLosers
                : sections.topOI
              ).map((stk) => {
                const live = latestTicks[stk.symbol] || stk;
                return (
                  <Link
                    key={stk.symbol}
                    to={`/stocks/${stk.symbol}`}
                    className="py-2.5 flex items-center justify-between hover:bg-[#152236]/50 px-1 rounded transition group"
                  >
                    <div>
                      <span className="font-bold text-xs text-white group-hover:text-[#4F8CFF] transition">
                        {stk.symbol}
                      </span>
                      <span className="text-[10px] text-[#94A3B8] block truncate max-w-[130px]">
                        {stk.companyName}
                      </span>
                    </div>

                    <div className="text-right font-mono-nums">
                      <div className="text-xs text-white font-semibold">
                        ₹{Number(live.price || live.currentPrice).toFixed(2)}
                      </div>
                      {marketTab === 'oi' ? (
                        <span className="text-[10px] text-[#F5B942] font-semibold">
                          {(stk.totalOI / 100000).toFixed(1)}L OI (PCR: {stk.pcr})
                        </span>
                      ) : (
                        <PriceChange pChange={live.pChange} showAmount={false} className="text-[11px]" />
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Highest Option Activity Snapshot */}
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#223148]">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                Options OI Hotspots
              </span>
              <span className="text-[10px] text-[#94A3B8] font-mono">PCR / Max Pain</span>
            </div>

            <div className="space-y-2.5">
              {sections.topOI.slice(0, 4).map((stk) => (
                <div key={stk.symbol} className="p-2.5 rounded bg-[#080D17] border border-[#223148] flex items-center justify-between text-xs">
                  <div>
                    <Link to={`/options?symbol=${stk.symbol}`} className="font-bold text-white hover:text-[#4F8CFF]">
                      {stk.symbol}
                    </Link>
                    <span className="text-[10px] text-[#94A3B8] block font-mono">
                      Max Pain: <strong className="text-white">₹{stk.maxPain}</strong>
                    </span>
                  </div>

                  <div className="text-right font-mono">
                    <span className={`text-xs font-bold ${stk.pcr >= 1 ? 'text-[#00C087]' : 'text-[#FF5364]'}`}>
                      PCR {stk.pcr}
                    </span>
                    <span className="text-[10px] text-[#94A3B8] block">
                      {(stk.totalOI / 100000).toFixed(1)}L Contracts
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
