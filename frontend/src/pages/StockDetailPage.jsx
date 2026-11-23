import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Activity,
  Calendar,
  Newspaper,
  Bell,
  Bookmark,
  Layers,
  ShieldCheck,
  CheckCircle2,
  BarChart2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import { getStockBySymbol, getOptionChain, createWatchlist, createAlert, getWatchlists } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange } from '../components/Common/PriceChange';
import { MarketCapBadge, OptionActiveBadge, VerificationBadge, ImpactBadge, SentimentBadge } from '../components/Common/StockBadge';

export const StockDetailPage = () => {
  const { symbol } = useParams();
  const stockSymbol = (symbol || 'RELIANCE').toUpperCase();

  const [stockData, setStockData] = useState(null);
  const [optionData, setOptionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Modal states for Alert & Watchlist
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertType, setAlertType] = useState('RESULTS_DATE');
  const [alertSuccess, setAlertSuccess] = useState('');
  const [watchlistSuccess, setWatchlistSuccess] = useState('');

  const { latestTicks } = useSocket();

  useEffect(() => {
    const fetchStockDetail = async () => {
      try {
        setLoading(true);
        setError(null);
        const [stockRes, optionRes] = await Promise.all([
          getStockBySymbol(stockSymbol),
          getOptionChain(stockSymbol),
        ]);
        setStockData(stockRes.data.data);
        setOptionData(optionRes.data.data);
      } catch (err) {
        setError(err.response?.data?.message || err.message || 'Failed to load stock details');
      } finally {
        setLoading(false);
      }
    };

    fetchStockDetail();
  }, [stockSymbol]);

  if (loading) return <LoadingSpinner text={`Initializing research terminal for ${stockSymbol}...`} />;
  if (error || !stockData) {
    return <EmptyState title="Stock Security Not Found" message={error || 'Unable to retrieve security intelligence'} />;
  }

  const { stock, events = [], news = [], announcements = [] } = stockData;
  const live = latestTicks[stock.symbol] || stock;

  const resultsEvents = events.filter((e) => e.eventCategory.includes('Results'));
  const dividendEvents = events.filter((e) => e.eventCategory.includes('Dividend'));
  const boardEvents = events.filter((e) => e.eventCategory.includes('Board Meeting'));
  const otherEvents = events.filter(
    (e) => !e.eventCategory.includes('Results') && !e.eventCategory.includes('Dividend') && !e.eventCategory.includes('Board Meeting')
  );

  // Recharts OI distribution data
  const oiChartData = optionData?.contracts
    ? (() => {
        const strikeMap = new Map();
        optionData.contracts.forEach((c) => {
          if (!strikeMap.has(c.strikePrice)) {
            strikeMap.set(c.strikePrice, { strike: c.strikePrice, CallOI: 0, PutOI: 0 });
          }
          const item = strikeMap.get(c.strikePrice);
          if (c.optionType === 'CE') item.CallOI = Math.round(c.openInterest / 1000);
          else item.PutOI = Math.round(c.openInterest / 1000);
        });
        const strikes = Array.from(strikeMap.values()).sort((a, b) => a.strike - b.strike);
        const atm = optionData.atmStrike;
        const atmIdx = strikes.findIndex((s) => s.strike === atm);
        if (atmIdx !== -1) {
          return strikes.slice(Math.max(0, atmIdx - 6), Math.min(strikes.length, atmIdx + 7));
        }
        return strikes.slice(0, 13);
      })()
    : [];

  // Sparkline price data for the overview chart
  const priceSparkline = [
    { time: '09:15', price: stock.open || stock.currentPrice * 0.99 },
    { time: '10:30', price: stock.low || stock.currentPrice * 0.985 },
    { time: '12:00', price: (stock.high + stock.low) / 2 },
    { time: '13:30', price: stock.high || stock.currentPrice * 1.01 },
    { time: '15:30', price: live.price || live.currentPrice },
  ];

  const handleCreateAlert = async (e) => {
    e.preventDefault();
    try {
      await createAlert({
        symbol: stock.symbol,
        title: `${stock.symbol} ${alertType.replace('_', ' ')} Alert`,
        alertType,
        conditionOperator: 'TRIGGER_ON_EVENT',
      });
      setAlertSuccess('Alert configured! You will receive in-app notifications.');
      setTimeout(() => {
        setAlertSuccess('');
        setAlertModalOpen(false);
      }, 2000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddToWatchlist = async () => {
    try {
      const res = await getWatchlists();
      const lists = res.data.data;
      if (lists && lists.length > 0) {
        const targetList = lists[0];
        const symbols = Array.from(new Set([...(targetList.symbols || []), stock.symbol]));
        await createWatchlist({ name: targetList.name, symbols });
        setWatchlistSuccess(`Added ${stock.symbol} to ${targetList.name}!`);
        setTimeout(() => setWatchlistSuccess(''), 2500);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'chain', label: 'Option Chain' },
    { id: 'results', label: `Results (${resultsEvents.length})` },
    { id: 'dividends', label: `Dividends (${dividendEvents.length})` },
    { id: 'events', label: `Corporate Events (${otherEvents.length + boardEvents.length})` },
    { id: 'announcements', label: `Announcements (${announcements.length})` },
    { id: 'news', label: `News (${news.length})` },
    { id: 'analytics', label: 'OI & Technicals' },
  ];

  return (
    <div className="space-y-4">
      {/* Master Institutional Header */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            {/* Monogram Logo */}
            <div className="w-12 h-12 rounded-lg bg-gradient-to-tr from-[#152236] to-[#223148] border border-[#223148] flex items-center justify-center font-bold text-white text-base font-mono shrink-0 shadow">
              {stock.symbol.slice(0, 3)}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-white tracking-tight">{stock.symbol}</h1>
                <MarketCapBadge category={stock.marketCapCategory} />
                <OptionActiveBadge ce={stock.activeCE} pe={stock.activePE} />
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30 font-semibold font-mono">
                  F&O LISTED
                </span>
              </div>

              <div className="text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-3 gap-y-1 font-mono">
                <span className="text-white font-sans font-medium">{stock.companyName}</span>
                <span>•</span>
                <span>Sector: {stock.sector}</span>
                <span>•</span>
                <span>ISIN: {stock.isin}</span>
                <span>•</span>
                <span>Lot: {stock.lotSize}</span>
              </div>
            </div>
          </div>

          {/* Price & Primary Actions */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-bold text-white font-mono-nums">
                ₹{Number(live.price || live.currentPrice).toFixed(2)}
              </div>
              <PriceChange
                change={live.change !== undefined ? live.change : stock.change}
                pChange={live.pChange !== undefined ? live.pChange : stock.pChange}
                className="text-xs"
              />
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleAddToWatchlist}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#080D17] hover:bg-[#152236] border border-[#223148] text-xs text-white transition font-medium"
              >
                <Bookmark className="w-3.5 h-3.5 text-[#4F8CFF]" />
                <span>Watchlist</span>
              </button>

              <button
                onClick={() => setAlertModalOpen(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white text-xs font-bold uppercase tracking-wider transition shadow-md shadow-[#4F8CFF]/20"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Set Alert</span>
              </button>
            </div>
          </div>
        </div>

        {watchlistSuccess && (
          <div className="mt-3 p-2 rounded bg-[#00C087]/15 border border-[#00C087]/30 text-[#00C087] text-xs font-semibold">
            {watchlistSuccess}
          </div>
        )}

        {/* Quick Stats Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-4 pt-3.5 border-t border-[#223148] text-xs text-[#94A3B8] font-mono">
          <div>
            <span className="text-[10px] block text-[#94A3B8]/70">Market Cap</span>
            <span className="font-semibold text-white">
              ₹{(stock.marketCap / 1000).toFixed(1)}k Cr
            </span>
          </div>
          <div>
            <span className="text-[10px] block text-[#94A3B8]/70">Day Range</span>
            <span className="font-semibold text-white">
              ₹{stock.low} - ₹{stock.high}
            </span>
          </div>
          <div>
            <span className="text-[10px] block text-[#94A3B8]/70">PCR</span>
            <span className="font-semibold text-[#00C087]">{stock.pcr}</span>
          </div>
          <div>
            <span className="text-[10px] block text-[#94A3B8]/70">Max Pain Strike</span>
            <span className="font-semibold text-purple-400">₹{stock.maxPain}</span>
          </div>
          <div>
            <span className="text-[10px] block text-[#94A3B8]/70">Available Expiries</span>
            <span className="font-semibold text-white">
              {stock.availableExpiries ? stock.availableExpiries.length : 3} Months
            </span>
          </div>
          <div>
            <span className="text-[10px] block text-[#94A3B8]/70">Liquidity Rating</span>
            <span className="font-semibold text-[#4F8CFF]">{stock.liquidityRating}</span>
          </div>
        </div>
      </div>

      {/* 8-Tab Navigation Bar */}
      <div className="flex border-b border-[#223148] space-x-1 overflow-x-auto no-scrollbar font-mono">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-2 px-3.5 text-xs font-semibold whitespace-nowrap transition border-b-2 -mb-[1px] ${
              activeTab === tab.id
                ? 'border-[#4F8CFF] text-[#4F8CFF] bg-[#4F8CFF]/5'
                : 'border-transparent text-[#94A3B8] hover:text-white hover:border-[#223148]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {/* Intraday Price Mini Chart */}
            <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider font-mono">
                  Intraday Price Trajectory
                </span>
                <span className="text-xs font-mono text-[#00C087] font-semibold">Live Tick Track</span>
              </div>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={priceSparkline}>
                    <defs>
                      <linearGradient id="stockPriceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F8CFF" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4F8CFF" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" stroke="#223148" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                    <YAxis domain={['auto', 'auto']} stroke="#223148" tick={{ fill: '#94A3B8', fontSize: 10 }} orientation="right" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#080D17', borderColor: '#223148', borderRadius: '6px', fontSize: '11px', color: '#F1F5F9' }}
                    />
                    <Area type="monotone" dataKey="price" stroke="#4F8CFF" strokeWidth={2} fill="url(#stockPriceGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Upcoming Event Radar Card */}
            <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3 flex items-center space-x-2 font-mono">
                <Calendar className="w-3.5 h-3.5 text-[#4F8CFF]" />
                <span>Upcoming Corporate Actions & Filings</span>
              </h3>

              {events.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-2">No corporate events scheduled for {stock.symbol}.</p>
              ) : (
                <div className="divide-y divide-[#223148]/60">
                  {events.map((ev) => (
                    <div key={ev._id || ev.title} className="py-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-xs font-bold text-white">{ev.title}</span>
                          <VerificationBadge status={ev.verificationStatus} />
                        </div>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5">{ev.description}</p>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <span className="text-xs font-bold text-[#00C087] block">
                          {new Date(ev.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                        <span className="text-[10px] text-[#94A3B8]">{ev.eventCategory}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Latest Stock News */}
            <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-3 flex items-center space-x-2 font-mono">
                <Newspaper className="w-3.5 h-3.5 text-[#00C087]" />
                <span>Stock Intelligence & Market Headlines</span>
              </h3>

              {news.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-2">No news headlines logged for {stock.symbol}.</p>
              ) : (
                <div className="space-y-2.5">
                  {news.map((item) => (
                    <div key={item._id || item.headline} className="p-3 rounded bg-[#080D17] border border-[#223148]">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center space-x-1.5">
                          <ImpactBadge impact={item.impact} />
                          <SentimentBadge sentiment={item.sentiment} />
                        </div>
                        <span className="text-[10px] text-[#94A3B8] font-mono">
                          {new Date(item.publishedAt).toLocaleDateString('en-IN')}
                        </span>
                      </div>
                      <h4 className="text-xs font-semibold text-white mt-1">{item.headline}</h4>
                      <p className="text-[11px] text-[#94A3B8] mt-0.5 leading-relaxed">{item.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: F&O Specs */}
          <div className="space-y-4">
            <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white pb-2 border-b border-[#223148] flex items-center space-x-2 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-[#4F8CFF]" />
                <span>F&O Derivatives Specifications</span>
              </h3>

              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between text-[#94A3B8]">
                  <span>NSE Symbol:</span>
                  <span className="font-bold text-white">{stock.symbol}</span>
                </div>
                <div className="flex justify-between text-[#94A3B8]">
                  <span>Instrument Type:</span>
                  <span className="text-white font-sans">Individual Equity Options</span>
                </div>
                <div className="flex justify-between text-[#94A3B8]">
                  <span>Contract Lot Size:</span>
                  <span className="text-[#00C087] font-bold">{stock.lotSize} Shares</span>
                </div>
                <div className="flex justify-between text-[#94A3B8]">
                  <span>Contract Style:</span>
                  <span className="text-white font-sans">European Style (CE / PE)</span>
                </div>
                <div className="flex justify-between text-[#94A3B8]">
                  <span>Strike Interval:</span>
                  <span className="text-white">₹{stock.strikeInterval || 20}</span>
                </div>
                <div className="flex justify-between text-[#94A3B8]">
                  <span>Open Interest:</span>
                  <span className="text-[#F5B942] font-bold">
                    {(stock.totalOI / 100000).toFixed(2)} Lakhs
                  </span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#223148]">
                <Link
                  to={`/options?symbol=${stock.symbol}`}
                  className="w-full block text-center py-2 bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white rounded-md text-xs font-bold uppercase tracking-wider transition"
                >
                  Open Full Option Chain Matrix
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: OPTION CHAIN */}
      {activeTab === 'chain' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>
              Options for {stock.symbol} ({stock.availableExpiries ? stock.availableExpiries[0] : 'Current Expiry'})
            </span>
            <Link to={`/options?symbol=${stock.symbol}`} className="text-[#4F8CFF] hover:underline font-semibold font-mono">
              Open in Fullscreen Matrix &rarr;
            </Link>
          </div>

          {optionData?.contracts ? (
            <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-x-auto">
              <table className="w-full text-center text-xs border-collapse font-mono-nums">
                <thead>
                  <tr className="bg-[#0D1523] border-b border-[#223148] text-[10px] text-[#94A3B8] font-bold uppercase font-mono">
                    <th className="py-2 px-2 text-right">Call OI</th>
                    <th className="py-2 px-2 text-right">Call LTP</th>
                    <th className="py-2 px-3 bg-[#080D17] text-white">Strike</th>
                    <th className="py-2 px-2 text-left">Put LTP</th>
                    <th className="py-2 px-2 text-left">Put OI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#223148]/50 text-[11px]">
                  {oiChartData.map((row) => (
                    <tr
                      key={row.strike}
                      className={row.strike === optionData.atmStrike ? 'bg-[#F5B942]/10 font-bold' : ''}
                    >
                      <td className="py-1.5 px-2 text-right text-slate-300">{row.CallOI}k</td>
                      <td className="py-1.5 px-2 text-right text-[#00C087] font-semibold">
                        ₹{optionData.contracts.find((c) => c.strikePrice === row.strike && c.optionType === 'CE')?.ltp || '-'}
                      </td>
                      <td
                        className={`py-1.5 px-3 font-mono font-bold ${
                          row.strike === optionData.atmStrike ? 'bg-[#F5B942] text-slate-950' : 'bg-[#080D17] text-white'
                        }`}
                      >
                        {row.strike}
                      </td>
                      <td className="py-1.5 px-2 text-left text-[#FF5364] font-semibold">
                        ₹{optionData.contracts.find((c) => c.strikePrice === row.strike && c.optionType === 'PE')?.ltp || '-'}
                      </td>
                      <td className="py-1.5 px-2 text-left text-slate-300">{row.PutOI}k</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="Option chain loading..." />
          )}
        </div>
      )}

      {/* Tab 3: RESULTS */}
      {activeTab === 'results' && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2 font-mono">
            <Calendar className="w-3.5 h-3.5 text-[#4F8CFF]" />
            <span>Quarterly & Annual Financial Results Schedule</span>
          </h3>

          {resultsEvents.length === 0 ? (
            <EmptyState title="No Results Scheduled" message="Board notices will appear here once announced." />
          ) : (
            <div className="divide-y divide-[#223148]/60">
              {resultsEvents.map((res) => (
                <div key={res._id || res.title} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-white">{res.title}</span>
                      <VerificationBadge status={res.verificationStatus} />
                    </div>
                    <span className="text-xs font-mono font-bold text-[#00C087]">
                      {new Date(res.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">{res.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: DIVIDENDS */}
      {activeTab === 'dividends' && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#00C087]" />
            <span>Dividend Declarations, Ex-Dates & Record Dates</span>
          </h3>

          {dividendEvents.length === 0 ? (
            <EmptyState title="No Active Dividends" message="No pending dividend corporate actions for this security." />
          ) : (
            <div className="divide-y divide-[#223148]/60">
              {dividendEvents.map((div) => (
                <div key={div._id || div.title} className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-white">{div.title}</span>
                      <span className="px-2 py-0.5 rounded bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30 text-xs font-bold font-mono">
                        ₹{div.dividendAmount} / Share
                      </span>
                    </div>
                    <p className="text-xs text-[#94A3B8] mt-1">{div.description}</p>
                  </div>
                  <div className="text-xs text-[#94A3B8] space-y-0.5 font-mono">
                    <div>Ex-Date: <strong className="text-white">{div.exDate ? new Date(div.exDate).toLocaleDateString('en-IN') : 'Announced'}</strong></div>
                    <div>Record Date: <strong className="text-white">{div.recordDate ? new Date(div.recordDate).toLocaleDateString('en-IN') : 'TBA'}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 5: CORPORATE EVENTS */}
      {activeTab === 'events' && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2 font-mono">
            <Activity className="w-3.5 h-3.5 text-purple-400" />
            <span>Board Meetings, AGMs & Bonus Issues</span>
          </h3>

          {[...boardEvents, ...otherEvents].length === 0 ? (
            <EmptyState title="No Corporate Events" message="No meetings or special actions on the docket." />
          ) : (
            <div className="divide-y divide-[#223148]/60">
              {[...boardEvents, ...otherEvents].map((ev) => (
                <div key={ev._id || ev.title} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-sm text-white">{ev.title}</span>
                      <VerificationBadge status={ev.verificationStatus} />
                    </div>
                    <span className="text-xs font-mono font-bold text-purple-400">
                      {new Date(ev.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </div>
                  <p className="text-xs text-[#94A3B8]">{ev.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 6: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2 font-mono">
            <Layers className="w-3.5 h-3.5 text-[#4F8CFF]" />
            <span>NSE Corporate Announcements (Regulation 30)</span>
          </h3>

          {announcements.length === 0 ? (
            <EmptyState title="No Filings Logged" message="No regulatory disclosures on file." />
          ) : (
            <div className="divide-y divide-[#223148]/60">
              {announcements.map((ann) => (
                <div key={ann._id || ann.headline} className="py-3 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#4F8CFF] font-bold font-mono">{ann.category}</span>
                    <span className="text-[#94A3B8] font-mono">
                      {new Date(ann.filingDate).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-white">{ann.headline}</h4>
                  <p className="text-[11px] text-[#94A3B8]">{ann.details}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 7: NEWS */}
      {activeTab === 'news' && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3.5">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2 font-mono">
            <Newspaper className="w-3.5 h-3.5 text-[#00C087]" />
            <span>Financial News Feed</span>
          </h3>

          {news.length === 0 ? (
            <EmptyState title="No News Logged" message="No tagged articles found for this stock." />
          ) : (
            <div className="space-y-3">
              {news.map((item) => (
                <div key={item._id || item.headline} className="p-3.5 rounded bg-[#080D17] border border-[#223148]">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center space-x-1.5">
                      <ImpactBadge impact={item.impact} />
                      <SentimentBadge sentiment={item.sentiment} />
                    </div>
                    <span className="text-[10px] text-[#94A3B8] font-mono">
                      {item.publisher} • {new Date(item.publishedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white">{item.headline}</h4>
                  <p className="text-[11px] text-[#94A3B8] mt-1 leading-relaxed">{item.summary}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 8: ANALYTICS & OI STRIKE DISTRIBUTION */}
      {activeTab === 'analytics' && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center space-x-2 font-mono">
            <BarChart2 className="w-3.5 h-3.5 text-[#4F8CFF]" />
            <span>Strike vs Open Interest Distribution (Calls vs Puts)</span>
          </h3>

          {oiChartData.length > 0 ? (
            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={oiChartData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                  <XAxis dataKey="strike" stroke="#223148" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                  <YAxis stroke="#223148" tick={{ fill: '#94A3B8', fontSize: 11 }} unit="k" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#080D17', borderColor: '#223148', borderRadius: '6px', fontSize: '11px', color: '#F1F5F9' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="CallOI" fill="#FF5364" name="Call Open Interest (Resistance)" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="PutOI" fill="#00C087" name="Put Open Interest (Support)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="OI data unavailable" />
          )}
        </div>
      )}

      {/* Alert Setup Modal */}
      {alertModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111C2C] border border-[#223148] rounded-xl max-w-md w-full p-5 shadow-2xl relative text-[#F1F5F9]">
            <h3 className="text-sm font-bold text-white mb-1">Set Event Alert for {stock.symbol}</h3>
            <p className="text-xs text-[#94A3B8] mb-4">
              Receive immediate in-app notifications when corporate filings or results dates are published.
            </p>

            {alertSuccess && (
              <div className="p-2.5 mb-3 rounded bg-[#00C087]/15 border border-[#00C087]/30 text-[#00C087] text-xs font-semibold">
                {alertSuccess}
              </div>
            )}

            <form onSubmit={handleCreateAlert} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1 font-mono">
                  Trigger Event Type
                </label>
                <select
                  value={alertType}
                  onChange={(e) => setAlertType(e.target.value)}
                  className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-xs text-white focus:outline-none focus:border-[#4F8CFF]"
                >
                  <option value="RESULTS_DATE">Quarterly / Annual Results Announcement</option>
                  <option value="BOARD_MEETING">Newly Announced Board Meeting</option>
                  <option value="DIVIDEND">Dividend Declaration & Record Date</option>
                  <option value="HIGH_IMPACT_NEWS">High-Impact News Announcement</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAlertModalOpen(false)}
                  className="px-3 py-1.5 rounded text-xs text-[#94A3B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white text-xs font-bold uppercase tracking-wider"
                >
                  Activate Alert
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
