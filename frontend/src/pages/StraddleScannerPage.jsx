import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Target,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Flame,
  Calendar,
  Zap,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Info,
  ChevronDown,
  ChevronUp,
  Filter,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { getStraddleScanner } from '../services/api';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange } from '../components/Common/PriceChange';
import { MarketCapBadge } from '../components/Common/StockBadge';

export const StraddleScannerPage = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [scannerData, setScannerData] = useState([]);
  const [summary, setSummary] = useState(null);

  // Filter States
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxMoveFilter, setMaxMoveFilter] = useState('ALL');
  const [maxOutlayFilter, setMaxOutlayFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortField, setSortField] = useState('moveRequiredPct');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showPlaybook, setShowPlaybook] = useState(false);

  // Fetch scanner data
  const loadScannerData = async (isManual = false) => {
    try {
      if (isManual) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const params = {
        limit: 500,
        sort: sortField,
        order: sortOrder,
      };

      if (activeTab !== 'all') params.tab = activeTab;
      if (categoryFilter !== 'ALL') params.category = categoryFilter;
      if (searchQuery) params.search = searchQuery;
      if (maxMoveFilter !== 'ALL') params.maxMove = maxMoveFilter;
      if (maxOutlayFilter !== 'ALL') params.maxOutlay = maxOutlayFilter;

      const res = await getStraddleScanner(params);
      const data = res.data.data;
      setScannerData(data.straddles || data.results || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      console.error('Failed to load straddle scanner:', err);
      setError(err.response?.data?.message || err.message || 'Failed to scan option straddles');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadScannerData();
  }, [activeTab, categoryFilter, maxMoveFilter, maxOutlayFilter, sortField, sortOrder]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      loadScannerData();
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-lg bg-[#F5B942]/10 border border-[#F5B942]/30 text-[#F5B942]">
              <Target className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  NSE F&O Option Straddle Scanner
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30">
                  Live Market Radar
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Real-time volatility & breakeven engine scanning all 269 eligible NSE F&O equities for Long Straddle opportunities
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => loadScannerData(true)}
            disabled={refreshing}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#080D17] hover:bg-[#152236] border border-[#223148] text-xs text-white transition font-mono"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#4F8CFF]' : ''}`} />
            <span>{refreshing ? 'Scanning...' : 'Refresh Radar'}</span>
          </button>

          <button
            onClick={() => setShowPlaybook(!showPlaybook)}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-md bg-[#4F8CFF]/15 hover:bg-[#4F8CFF]/25 border border-[#4F8CFF]/40 text-[#4F8CFF] text-xs font-semibold transition"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Straddle Playbook</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-nums">
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[10px] text-[#94A3B8] uppercase font-bold tracking-wider block font-mono">
              Market Avg Breakeven Move
            </span>
            <div className="text-lg font-bold text-white mt-1">
              ±{summary.avgMoveRequiredPct}%
            </div>
            <span className="text-[10px] text-[#94A3B8]">Across 269 F&O underlyings</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[10px] text-[#94A3B8] uppercase font-bold tracking-wider block font-mono">
              Lowest Move (Best Buyer)
            </span>
            <div className="text-lg font-bold text-[#00C087] mt-1 flex items-center space-x-1">
              <span>{summary.lowestMoveStraddle?.symbol}</span>
              <span className="text-xs text-[#00C087]/80 font-normal">
                (±{summary.lowestMoveStraddle?.move}%)
              </span>
            </div>
            <span className="text-[10px] text-[#00C087]">High probability of breakout profit</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[10px] text-[#94A3B8] uppercase font-bold tracking-wider block font-mono">
              Highest Straddle IV
            </span>
            <div className="text-lg font-bold text-[#F5B942] mt-1 flex items-center space-x-1">
              <span>{summary.highestIVStraddle?.symbol}</span>
              <span className="text-xs text-[#F5B942]/80 font-normal">
                ({summary.highestIVStraddle?.iv}%)
              </span>
            </div>
            <span className="text-[10px] text-[#94A3B8]">High volatility / elevated premium</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[10px] text-[#94A3B8] uppercase font-bold tracking-wider block font-mono">
              Earnings Radar Catalysts
            </span>
            <div className="text-lg font-bold text-purple-400 mt-1">
              {summary.earningsCatalystCount} Stocks
            </div>
            <span className="text-[10px] text-purple-300">Upcoming financial results scheduled</span>
          </div>
        </div>
      )}

      {/* Collapsible Playbook Guide */}
      {showPlaybook && (
        <div className="bg-[#111C2C] border border-[#4F8CFF]/30 rounded-lg p-4 text-xs space-y-2 text-[#94A3B8]">
          <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Info className="w-4 h-4 text-[#4F8CFF]" />
            <span>How to Trade Long Option Straddles (ATM Call + ATM Put)</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <strong className="text-white block mb-1">1. The Core Setup</strong>
              Buy simultaneous ATM Strike Call (CE) and ATM Strike Put (PE) on the same underlying stock and monthly expiry. You are completely direction-neutral.
            </div>
            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <strong className="text-[#00C087] block mb-1">2. When You Make Money</strong>
              Profit is made whenever the stock moves aggressively in EITHER direction beyond the breakeven point (Required Move %). The greater the swing, the higher the return.
            </div>
            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <strong className="text-[#FF5364] block mb-1">3. Max Risk & Protection</strong>
              Max Loss is strictly capped at the Combined Premium paid. If the stock does not move at all, time decay (Theta) will erode premium by expiry.
            </div>
          </div>
        </div>
      )}

      {/* Preset Strategy Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-[#223148] pb-2 text-xs font-semibold">
        {[
          { id: 'all', label: 'All 269 Straddles', icon: Target },
          { id: 'cheapest', label: '🔥 Lowest Move Required (Best Buyers)', icon: Flame },
          { id: 'earnings', label: '📅 Earnings Catalyst Radar', icon: Calendar },
          { id: 'high_iv', label: '⚡ High IV (Expensive Premium)', icon: Zap },
          { id: 'low_iv', label: '🧊 Low IV (Volatility Squeeze)', icon: SlidersHorizontal },
          { id: 'large_cap', label: 'Large Cap Straddles', icon: TrendingUp },
          { id: 'mid_cap', label: 'Mid Cap Straddles', icon: SlidersHorizontal },
          { id: 'small_cap', label: 'Small Cap Straddles', icon: SlidersHorizontal },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition ${
                isActive
                  ? 'bg-[#4F8CFF] text-white shadow-md shadow-[#4F8CFF]/20'
                  : 'bg-[#111C2C] text-[#94A3B8] hover:bg-[#152236] hover:text-white border border-[#223148]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Multi-Factor Filter Bar */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search ticker or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 bg-[#080D17] border border-[#223148] rounded-md text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#4F8CFF] w-48 sm:w-60"
            />
          </div>

          {/* Max Move Filter */}
          <div>
            <select
              value={maxMoveFilter}
              onChange={(e) => setMaxMoveFilter(e.target.value)}
              className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">All Move Thresholds</option>
              <option value="1.0">Target Move &lt; 1.0%</option>
              <option value="1.5">Target Move &lt; 1.5%</option>
              <option value="2.0">Target Move &lt; 2.0%</option>
              <option value="3.0">Target Move &lt; 3.0%</option>
            </select>
          </div>

          {/* Max Outlay Filter */}
          <div>
            <select
              value={maxOutlayFilter}
              onChange={(e) => setMaxOutlayFilter(e.target.value)}
              className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">All Capital Outlays</option>
              <option value="5000">Max Outlay &lt; ₹5,000</option>
              <option value="10000">Max Outlay &lt; ₹10,000</option>
              <option value="25000">Max Outlay &lt; ₹25,000</option>
              <option value="50000">Max Outlay &lt; ₹50,000</option>
            </select>
          </div>

          {/* Market Cap Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">All Market Caps</option>
              <option value="Large Cap">Large Cap</option>
              <option value="Mid Cap">Mid Cap</option>
              <option value="Small Cap">Small Cap</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-[#94A3B8] font-mono">
          Showing <strong className="text-white">{scannerData.length}</strong> Straddles
        </div>
      </div>

      {/* Main Straddle Scanner Table */}
      {loading ? (
        <LoadingSpinner text="Scanning option straddle pricing and breakevens across 269 securities..." />
      ) : error ? (
        <EmptyState title="Scanner Error" message={error} />
      ) : scannerData.length === 0 ? (
        <EmptyState
          title="No Straddles Match Your Filters"
          message="Try loosening your maximum required move or capital outlay constraints."
        />
      ) : (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse font-mono-nums">
              <thead>
                <tr className="bg-[#0D1523] border-b border-[#223148] text-[10px] text-[#94A3B8] font-bold uppercase tracking-wider select-none font-mono">
                  <th className="py-2.5 px-3">Underlying Security</th>
                  <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('currentPrice')}>
                    Spot Price
                  </th>
                  <th className="py-2.5 px-2.5 text-center">ATM Strike / Lot</th>
                  <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('combinedPremium')}>
                    Premium (CE+PE)
                  </th>
                  <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('totalOutlay')}>
                    Cost / Lot (Max Loss)
                  </th>
                  <th className="py-2.5 px-3 text-center">Breakeven Range</th>
                  <th className="py-2.5 px-3 text-right cursor-pointer hover:text-white" onClick={() => handleSort('moveRequiredPct')}>
                    Required Move %
                  </th>
                  <th className="py-2.5 px-2.5 text-right cursor-pointer hover:text-white" onClick={() => handleSort('straddleIV')}>
                    Straddle IV
                  </th>
                  <th className="py-2.5 px-2.5 text-center">Catalyst Radar</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#223148]/50 text-[11px]">
                {scannerData.map((row) => {
                  const isLowMove = row.moveRequiredPct <= 1.2;
                  const isModerateMove = row.moveRequiredPct > 1.2 && row.moveRequiredPct <= 2.5;

                  return (
                    <tr
                      key={row.symbol}
                      className="hover:bg-[#152236]/70 transition group"
                    >
                      {/* Security */}
                      <td className="py-2 px-3">
                        <div className="flex items-center space-x-2">
                          <div>
                            <Link
                              to={`/stocks/${row.symbol}`}
                              className="font-bold text-white hover:text-[#4F8CFF] transition font-mono"
                            >
                              {row.symbol}
                            </Link>
                            <div className="text-[10px] text-[#94A3B8] truncate max-w-[140px] sm:max-w-[180px]">
                              {row.companyName}
                            </div>
                          </div>
                          <MarketCapBadge category={row.marketCapCategory} className="text-[9px] px-1 py-0.2" />
                        </div>
                      </td>

                      {/* Spot Price */}
                      <td className="py-2 px-2.5 text-right">
                        <div className="font-bold text-white">
                          ₹{Number(row.currentPrice).toFixed(2)}
                        </div>
                        <PriceChange change={row.change} pChange={row.pChange} className="text-[10px]" />
                      </td>

                      {/* ATM Strike / Lot */}
                      <td className="py-2 px-2.5 text-center">
                        <div className="font-bold text-[#F5B942]">
                          ₹{row.atmStrike}
                        </div>
                        <span className="text-[10px] text-[#94A3B8]">
                          {row.lotSize} shares/lot
                        </span>
                      </td>

                      {/* Combined Premium */}
                      <td className="py-2 px-2.5 text-right">
                        <div className="font-bold text-white">
                          ₹{Number(row.combinedPremium).toFixed(2)}
                        </div>
                        <div className="text-[9px] text-[#94A3B8]">
                          CE ₹{row.cePrice} | PE ₹{row.pePrice}
                        </div>
                      </td>

                      {/* Total Outlay */}
                      <td className="py-2 px-2.5 text-right">
                        <div className="font-bold text-[#F5B942]">
                          ₹{row.totalOutlay.toLocaleString('en-IN')}
                        </div>
                        <span className="text-[9px] text-[#94A3B8]">
                          Max Loss Cap
                        </span>
                      </td>

                      {/* Breakeven Range */}
                      <td className="py-2 px-3 text-center">
                        <div className="flex items-center justify-center space-x-1 font-mono text-[10px]">
                          <span className="text-[#FF5364]">₹{row.lowerBreakeven}</span>
                          <span className="text-[#94A3B8]">⟷</span>
                          <span className="text-[#00C087]">₹{row.upperBreakeven}</span>
                        </div>
                        <div className="text-[9px] text-[#94A3B8]">
                          Breakout profit bands
                        </div>
                      </td>

                      {/* Required Move % */}
                      <td className="py-2 px-3 text-right">
                        <div
                          className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-xs font-bold font-mono ${
                            isLowMove
                              ? 'bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30'
                              : isModerateMove
                              ? 'bg-[#4F8CFF]/15 text-[#4F8CFF] border border-[#4F8CFF]/30'
                              : 'bg-[#FF5364]/15 text-[#FF5364] border border-[#FF5364]/30'
                          }`}
                        >
                          <span>±{row.moveRequiredPct}%</span>
                        </div>
                        <span className="block text-[9px] text-[#94A3B8] mt-0.5">
                          {isLowMove ? 'High Buyer Edge' : isModerateMove ? 'Standard' : 'Volatile'}
                        </span>
                      </td>

                      {/* Straddle IV */}
                      <td className="py-2 px-2.5 text-right">
                        <div className="font-bold text-white font-mono">
                          {row.straddleIV}%
                        </div>
                        <span className="text-[9px] text-[#94A3B8] block">
                          Δ {row.netDelta >= 0 ? `+${row.netDelta}` : row.netDelta}
                        </span>
                      </td>

                      {/* Catalyst Radar */}
                      <td className="py-2 px-2.5 text-center">
                        {row.hasUpcomingResults ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
                            <Calendar className="w-2.5 h-2.5" />
                            <span>Results Scheduled</span>
                          </span>
                        ) : row.hasUpcomingDividend ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <span>Dividend</span>
                          </span>
                        ) : row.hasUpcomingBoardMeeting ? (
                          <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                            <span>Board Meet</span>
                          </span>
                        ) : (
                          <span className="text-[#94A3B8] text-[10px] font-mono">-</span>
                        )}
                      </td>

                      {/* Action */}
                      <td className="py-2 px-3 text-center">
                        <Link
                          to={`/options?symbol=${row.symbol}`}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-[#080D17] hover:bg-[#4F8CFF] hover:text-white border border-[#223148] text-[#4F8CFF] text-[11px] font-semibold transition group-hover:border-[#4F8CFF]"
                        >
                          <span>Open Matrix</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
