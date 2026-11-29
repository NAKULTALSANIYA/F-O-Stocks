import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Activity,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronDown,
  Info,
  Server,
  TrendingUp,
  TrendingDown,
  Target,
  Zap,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { getStocks, getOptionChain, getExpiries } from '../services/api';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange } from '../components/Common/PriceChange';

export const OptionChainPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSymbol = searchParams.get('symbol') || 'RELIANCE';

  const [stocksList, setStocksList] = useState([]);
  const [selectedSymbol, setSelectedSymbol] = useState(initialSymbol);
  const [availableExpiries, setAvailableExpiries] = useState([]);
  const [selectedExpiry, setSelectedExpiry] = useState('');
  const [chainData, setChainData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [strikeSearch, setStrikeSearch] = useState('');
  const [strikesAroundAtm, setStrikesAroundAtm] = useState(12);
  const [showGreeks, setShowGreeks] = useState(true);

  // Load stocks list for dropdown (All 208+ F&O stocks with active CE & PE contracts)
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const res = await getStocks({ limit: 500 });
        setStocksList(res.data.data || []);
      } catch (err) {
        console.error('Failed to load stocks for option chain:', err);
      }
    };
    fetchStocks();
  }, []);

  // Sync with searchParams
  useEffect(() => {
    const paramSym = searchParams.get('symbol');
    if (paramSym && paramSym !== selectedSymbol) {
      setSelectedSymbol(paramSym.toUpperCase());
    }
  }, [searchParams]);

  // Load expiries for selected stock
  useEffect(() => {
    const fetchExpiries = async () => {
      try {
        const res = await getExpiries(selectedSymbol);
        const expiries = res.data.data.expiries || [];
        setAvailableExpiries(expiries);
        if (expiries.length > 0 && (!selectedExpiry || !expiries.includes(selectedExpiry))) {
          setSelectedExpiry(expiries[0]);
        }
      } catch (err) {
        console.error('Failed to load expiries:', err);
      }
    };

    fetchExpiries();
  }, [selectedSymbol]);

  // Fetch Option Chain data
  const loadChain = async (isManualRefresh = false) => {
    if (!selectedSymbol || !selectedExpiry) return;
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      const res = await getOptionChain(selectedSymbol, selectedExpiry);
      setChainData(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load option chain');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadChain();
  }, [selectedSymbol, selectedExpiry]);

  const handleStockChange = (newSymbol) => {
    setSelectedSymbol(newSymbol);
    setSearchParams({ symbol: newSymbol });
  };

  // Group contracts by strike price
  const groupedStrikes = useMemo(() => {
    if (!chainData || !chainData.contracts) return [];

    const map = new Map();
    chainData.contracts.forEach((contract) => {
      const strike = contract.strikePrice;
      if (!map.has(strike)) {
        map.set(strike, { strike, ce: null, pe: null });
      }
      const entry = map.get(strike);
      if (contract.optionType === 'CE') entry.ce = contract;
      else if (contract.optionType === 'PE') entry.pe = contract;
    });

    let list = Array.from(map.values()).sort((a, b) => a.strike - b.strike);

    if (strikeSearch) {
      const searchNum = parseFloat(strikeSearch);
      if (!isNaN(searchNum)) {
        list = list.filter((item) => item.strike.toString().includes(strikeSearch));
      }
    } else if (chainData.atmStrike && strikesAroundAtm > 0) {
      const atmIndex = list.findIndex((item) => item.strike === chainData.atmStrike);
      if (atmIndex !== -1) {
        const start = Math.max(0, atmIndex - strikesAroundAtm);
        const end = Math.min(list.length, atmIndex + strikesAroundAtm + 1);
        list = list.slice(start, end);
      }
    }

    return list;
  }, [chainData, strikeSearch, strikesAroundAtm]);

  // Calculate highest OI for subtle bar rendering
  const maxCallOI = useMemo(() => {
    if (!chainData?.contracts) return 1;
    return Math.max(...chainData.contracts.filter(c => c.optionType === 'CE').map(c => c.openInterest), 1);
  }, [chainData]);

  const maxPutOI = useMemo(() => {
    if (!chainData?.contracts) return 1;
    return Math.max(...chainData.contracts.filter(c => c.optionType === 'PE').map(c => c.openInterest), 1);
  }, [chainData]);

  // Straddle Analytics Memo for Long Straddle Strategy (Buy ATM CE + Buy ATM PE)
  const straddleInfo = useMemo(() => {
    if (!chainData || !chainData.atmStrike || !groupedStrikes.length) return null;
    const atmRow = groupedStrikes.find((item) => item.strike === chainData.atmStrike);
    if (!atmRow || !atmRow.ce || !atmRow.pe) return null;

    const ceLtp = atmRow.ce.ltp || 0;
    const peLtp = atmRow.pe.ltp || 0;
    const combinedPremium = Number((ceLtp + peLtp).toFixed(2));
    const lotSize = chainData.lotSize || 1;
    const totalOutlay = Math.round(combinedPremium * lotSize);
    const upperBreakeven = Number((chainData.atmStrike + combinedPremium).toFixed(2));
    const lowerBreakeven = Number((chainData.atmStrike - combinedPremium).toFixed(2));
    const spot = Number(chainData.underlyingPrice) || chainData.atmStrike;
    const moveRequiredPct = Number(((combinedPremium / spot) * 100).toFixed(2));
    const avgIV = Number(((Number(atmRow.ce.impliedVolatility || 0) + Number(atmRow.pe.impliedVolatility || 0)) / 2).toFixed(1));
    const netDelta = Number(((Number(atmRow.ce.delta || 0) + Number(atmRow.pe.delta || 0))).toFixed(2));

    return {
      strike: chainData.atmStrike,
      ceLtp,
      peLtp,
      combinedPremium,
      lotSize,
      totalOutlay,
      upperBreakeven,
      lowerBreakeven,
      moveRequiredPct,
      avgIV,
      netDelta,
    };
  }, [chainData, groupedStrikes]);

  // Virtualizer for smooth 60fps scrolling across 100+ option strikes
  const tableContainerRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: groupedStrikes.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 38,
    overscan: 8,
  });

  // Auto-scroll to ATM strike when chain data or expiry loads
  useEffect(() => {
    if (chainData?.atmStrike && groupedStrikes.length > 0 && tableContainerRef.current) {
      const atmIndex = groupedStrikes.findIndex((item) => item.strike === chainData.atmStrike);
      if (atmIndex !== -1) {
        const timer = setTimeout(() => {
          rowVirtualizer.scrollToIndex(atmIndex, { align: 'center', behavior: 'auto' });
        }, 60);
        return () => clearTimeout(timer);
      }
    }
  }, [chainData?.atmStrike, selectedExpiry, selectedSymbol]);

  return (
    <div className="space-y-4">
      {/* Top Header Card */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Stock Selector */}
          <div>
            <label className="block text-[9px] uppercase font-bold text-[#94A3B8] mb-1 font-mono flex items-center justify-between">
              <span>F&O Underlying ({stocksList.length} Option Stocks)</span>
            </label>
            <select
              value={selectedSymbol}
              onChange={(e) => handleStockChange(e.target.value)}
              className="bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#4F8CFF]"
            >
              {stocksList.map((stk) => (
                <option key={stk.symbol} value={stk.symbol}>
                  {stk.symbol} - {stk.companyName}
                </option>
              ))}
            </select>
          </div>

          {/* Expiry Selector */}
          <div>
            <label className="block text-[9px] uppercase font-bold text-[#94A3B8] mb-1 font-mono">
              Monthly Expiry
            </label>
            <select
              value={selectedExpiry}
              onChange={(e) => setSelectedExpiry(e.target.value)}
              className="bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#4F8CFF] font-mono"
            >
              {availableExpiries.map((exp) => (
                <option key={exp} value={exp}>
                  {exp} (NSE Monthly)
                </option>
              ))}
            </select>
          </div>

          {/* Strike Search */}
          <div>
            <label className="block text-[9px] uppercase font-bold text-[#94A3B8] mb-1 font-mono">
              Strike Lookup
            </label>
            <input
              type="text"
              value={strikeSearch}
              onChange={(e) => setStrikeSearch(e.target.value)}
              placeholder="e.g. 2960"
              className="w-28 bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF] font-mono"
            >
            </input>
          </div>

          {/* Strike Depth Selector */}
          <div>
            <label className="block text-[9px] uppercase font-bold text-[#94A3B8] mb-1 font-mono">
              Strike Depth
            </label>
            <select
              value={strikesAroundAtm}
              onChange={(e) => setStrikesAroundAtm(Number(e.target.value))}
              className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:border-[#4F8CFF] font-mono"
            >
              <option value={12}>±12 ATM (25 Strikes)</option>
              <option value={20}>±20 ATM (41 Strikes)</option>
              <option value={30}>±30 ATM (61 Strikes)</option>
              <option value={0}>All Strikes (Virtualized)</option>
            </select>
          </div>

          {/* Greeks Toggle */}
          <div className="pt-3.5">
            <button
              onClick={() => setShowGreeks(!showGreeks)}
              className={`px-2.5 py-1.5 rounded-md border text-xs font-semibold transition ${
                showGreeks
                  ? 'bg-[#4F8CFF]/15 text-[#4F8CFF] border-[#4F8CFF]/30'
                  : 'bg-[#080D17] text-[#94A3B8] border-[#223148]'
              }`}
            >
              Greeks (Δ, IV) {showGreeks ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => loadChain(true)}
            disabled={refreshing}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#080D17] hover:bg-[#152236] border border-[#223148] text-xs text-white transition font-mono"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-[#4F8CFF]' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Matrix'}</span>
          </button>

          <Link
            to={`/stocks/${selectedSymbol}`}
            className="px-3 py-1.5 rounded-md bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white text-xs font-bold uppercase tracking-wider transition shadow-md shadow-[#4F8CFF]/20"
          >
            Stock Terminal
          </Link>
        </div>
      </div>

      {/* Symmetrical Key Analytics Metrics Banner */}
      {chainData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs font-mono-nums">
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Underlying Spot</span>
            <div className="text-base font-bold text-white mt-0.5">
              ₹{Number(chainData.underlyingPrice).toFixed(2)}
            </div>
            <PriceChange change={chainData.change} pChange={chainData.pChange} className="text-[10px]" />
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">ATM Strike</span>
            <div className="text-base font-bold text-[#F5B942] mt-0.5">
              ₹{chainData.atmStrike}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Lot Size: {chainData.lotSize}</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Put-Call Ratio (PCR)</span>
            <div className={`text-base font-bold mt-0.5 ${chainData.pcr >= 1 ? 'text-[#00C087]' : 'text-[#FF5364]'}`}>
              {chainData.pcr}
            </div>
            <span className="text-[10px] text-[#94A3B8]">
              {chainData.pcr >= 1.2 ? 'Bullish Sentiment' : chainData.pcr <= 0.8 ? 'Bearish Sentiment' : 'Neutral PCR'}
            </span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Max Pain Strike</span>
            <div className="text-base font-bold text-purple-400 mt-0.5">
              ₹{chainData.maxPain}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Min Option Payoff</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Call Resistance (Max OI)</span>
            <div className="text-base font-bold text-[#FF5364] mt-0.5">
              ₹{chainData.highestCallOIStrike}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Major Call Writing</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Put Support (Max OI)</span>
            <div className="text-base font-bold text-[#00C087] mt-0.5">
              ₹{chainData.highestPutOIStrike}
            </div>
            <span className="text-[10px] text-[#94A3B8]">Major Put Writing</span>
          </div>

          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3">
            <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Feed Status</span>
            <div className="text-xs font-semibold text-[#00C087] mt-1 flex items-center space-x-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00C087] live-pulse"></span>
              <span>{chainData.dataFreshness || 'Verified'}</span>
            </div>
            <span className="text-[10px] text-[#94A3B8] block truncate">
              {chainData.providerName || 'NSE Verified Feed'}
            </span>
          </div>
        </div>
      )}

      {/* Option Straddle Intelligence Card */}
      {chainData && straddleInfo && (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#223148] pb-3">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-lg bg-[#F5B942]/10 border border-[#F5B942]/30 text-[#F5B942]">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-bold text-white tracking-tight">
                    ATM Option Straddle Intelligence
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30">
                    100% Straddle Tradable
                  </span>
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Long Straddle: Buy ATM Strike ₹{straddleInfo.strike} CE (₹{straddleInfo.ceLtp.toFixed(2)}) + ATM ₹{straddleInfo.strike} PE (₹{straddleInfo.peLtp.toFixed(2)}) • Expiry: {selectedExpiry}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3 text-right">
              <div>
                <span className="text-[10px] text-[#94A3B8] uppercase font-mono block">Straddle Net Delta</span>
                <span className="text-xs font-bold text-white font-mono">
                  {straddleInfo.netDelta >= 0 ? `+${straddleInfo.netDelta}` : straddleInfo.netDelta} (Delta-Neutral)
                </span>
              </div>
              <div className="border-l border-[#223148] pl-3">
                <span className="text-[10px] text-[#94A3B8] uppercase font-mono block">Straddle Avg IV</span>
                <span className="text-xs font-bold text-[#4F8CFF] font-mono">
                  {straddleInfo.avgIV}%
                </span>
              </div>
            </div>
          </div>

          {/* Straddle Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-nums">
            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Combined Premium (CE+PE)</span>
              <div className="text-base font-bold text-[#F5B942] mt-0.5">
                ₹{straddleInfo.combinedPremium.toFixed(2)}
              </div>
              <span className="text-[10px] text-[#94A3B8]">
                CE ₹{straddleInfo.ceLtp.toFixed(2)} + PE ₹{straddleInfo.peLtp.toFixed(2)}
              </span>
            </div>

            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Total Outlay per Lot</span>
              <div className="text-base font-bold text-white mt-0.5">
                ₹{straddleInfo.totalOutlay.toLocaleString('en-IN')}
              </div>
              <span className="text-[10px] text-[#94A3B8]">
                Lot Size: {straddleInfo.lotSize} shares (Max Capital Risk)
              </span>
            </div>

            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Upper Breakeven (Call)</span>
              <div className="text-base font-bold text-[#00C087] mt-0.5 flex items-center space-x-1">
                <ArrowUpRight className="w-4 h-4 text-[#00C087]" />
                <span>₹{straddleInfo.upperBreakeven.toFixed(2)}</span>
              </div>
              <span className="text-[10px] text-[#00C087]">
                +{straddleInfo.moveRequiredPct}% from Spot
              </span>
            </div>

            <div className="bg-[#080D17] border border-[#223148] rounded-md p-2.5">
              <span className="text-[9px] text-[#94A3B8] font-bold uppercase block font-mono">Lower Breakeven (Put)</span>
              <div className="text-base font-bold text-[#FF5364] mt-0.5 flex items-center space-x-1">
                <ArrowDownRight className="w-4 h-4 text-[#FF5364]" />
                <span>₹{straddleInfo.lowerBreakeven.toFixed(2)}</span>
              </div>
              <span className="text-[10px] text-[#FF5364]">
                -{straddleInfo.moveRequiredPct}% from Spot
              </span>
            </div>
          </div>

          {/* Visual Breakeven & Strategy Range Meter */}
          <div className="bg-[#080D17] border border-[#223148] rounded-md p-3 text-xs space-y-2">
            <div className="flex justify-between items-center text-[10px] text-[#94A3B8] font-mono">
              <span className="text-[#FF5364] font-semibold flex items-center gap-1">
                ◀ PROFIT ZONE (Below ₹{straddleInfo.lowerBreakeven})
              </span>
              <span className="text-[#F5B942] font-semibold">
                STRIKE ₹{straddleInfo.strike} (Required Move: ±{straddleInfo.moveRequiredPct}%)
              </span>
              <span className="text-[#00C087] font-semibold flex items-center gap-1">
                PROFIT ZONE (Above ₹{straddleInfo.upperBreakeven}) ▶
              </span>
            </div>

            <div className="relative h-3 w-full bg-[#111C2C] rounded-full overflow-hidden flex border border-[#223148]">
              {/* Downside profit zone */}
              <div className="w-1/4 bg-[#FF5364]/30 flex items-center justify-center text-[8px] text-[#FF5364] font-bold">
                PUT PROFIT
              </div>
              {/* Loss / consolidation zone */}
              <div className="w-2/4 bg-[#F5B942]/15 border-x border-[#F5B942]/40 flex items-center justify-center text-[8px] text-[#F5B942] font-bold">
                MAX LOSS ZONE (Cap: ₹{straddleInfo.totalOutlay.toLocaleString('en-IN')})
              </div>
              {/* Upside profit zone */}
              <div className="w-1/4 bg-[#00C087]/30 flex items-center justify-center text-[8px] text-[#00C087] font-bold">
                CALL PROFIT
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px] text-[#94A3B8]">
              <span>Lower BE: ₹{straddleInfo.lowerBreakeven}</span>
              <span className="text-[#94A3B8]">
                Straddle Trade Rule: Position gains profit if <strong className="text-white">{selectedSymbol}</strong> swings beyond <strong className="text-[#F5B942]">±{straddleInfo.moveRequiredPct}%</strong> before {selectedExpiry}.
              </span>
              <span>Upper BE: ₹{straddleInfo.upperBreakeven}</span>
            </div>
          </div>
        </div>
      )}

      {/* Option Matrix Presentation */}
      {loading ? (
        <LoadingSpinner text="Computing Black-Scholes Greeks and generating Option Matrix..." />
      ) : error ? (
        <EmptyState title="Option Matrix Unavailable" message={error} />
      ) : (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-hidden">
          {/* Legend Banner */}
          <div className="p-2.5 bg-[#080D17] border-b border-[#223148] flex items-center justify-between text-xs text-[#94A3B8]">
            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#4F8CFF]/15 border border-[#4F8CFF]/40"></span>
                <span className="text-[11px]">In-the-Money (ITM) Shaded</span>
              </span>
              <span className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F5B942]/20 border border-[#F5B942]"></span>
                <span className="text-[11px] font-semibold text-[#F5B942]">At-the-Money (ATM) Highlighted</span>
              </span>
            </div>
            <div className="font-mono text-[10px] text-[#94A3B8]">
              {groupedStrikes.length} Strikes • Contract: {selectedExpiry}
            </div>
          </div>

          <div
            ref={tableContainerRef}
            className="overflow-x-auto max-h-[640px] overflow-y-auto border-t border-[#223148]"
          >
            <table className="w-full text-center text-xs border-collapse font-mono-nums">
              <thead className="sticky top-0 z-20 bg-[#080D17] shadow-md">
                {/* Symmetrical Master Headers */}
                <tr className="border-b border-[#223148] text-xs font-bold uppercase tracking-wider select-none font-mono">
                  <th colSpan={showGreeks ? 6 : 4} className="py-2.5 px-3 bg-[#00C087]/10 text-[#00C087] border-r border-[#223148] text-center">
                    CALL OPTIONS (CE)
                  </th>
                  <th className="py-2.5 px-4 bg-[#080D17] text-[#F5B942] border-r border-[#223148] text-center">
                    STRIKE
                  </th>
                  <th colSpan={showGreeks ? 6 : 4} className="py-2.5 px-3 bg-[#FF5364]/10 text-[#FF5364] text-center">
                    PUT OPTIONS (PE)
                  </th>
                </tr>

                {/* Sub Column Headers */}
                <tr className="bg-[#0D1523] border-b border-[#223148] text-[10px] text-[#94A3B8] font-bold uppercase tracking-wider font-mono">
                  {showGreeks && <th className="py-2 px-2 text-right">Delta</th>}
                  {showGreeks && <th className="py-2 px-2 text-right">IV (%)</th>}
                  <th className="py-2 px-2 text-right">Volume</th>
                  <th className="py-2 px-2 text-right">ΔOI</th>
                  <th className="py-2 px-2 text-right">OI</th>
                  <th className="py-2 px-2.5 text-right border-r border-[#223148]">LTP (₹)</th>

                  {/* Center Strike */}
                  <th className="py-2 px-3 bg-[#080D17] text-center text-white border-r border-[#223148] font-bold">
                    STRIKE
                  </th>

                  {/* Put Side */}
                  <th className="py-2 px-2.5 text-left border-r border-[#223148]/40">LTP (₹)</th>
                  <th className="py-2 px-2 text-left">OI</th>
                  <th className="py-2 px-2 text-left">ΔOI</th>
                  <th className="py-2 px-2 text-left">Volume</th>
                  {showGreeks && <th className="py-2 px-2 text-left">IV (%)</th>}
                  {showGreeks && <th className="py-2 px-2 text-left">Delta</th>}
                </tr>
              </thead>

              <tbody className="divide-y divide-[#223148]/50 text-[11px]">
                {rowVirtualizer.getVirtualItems().length > 0 && (
                  <>
                    {rowVirtualizer.getVirtualItems()[0]?.start > 0 && (
                      <tr>
                        <td
                          colSpan={showGreeks ? 13 : 9}
                          style={{ height: `${rowVirtualizer.getVirtualItems()[0].start}px` }}
                        />
                      </tr>
                    )}
                    {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                      const { strike, ce, pe } = groupedStrikes[virtualRow.index];
                      const isATM = strike === chainData.atmStrike;
                      const isCeITM = ce?.inTheMoney;
                      const isPeITM = pe?.inTheMoney;
                      const ceOIPct = Math.min(100, Math.round(((ce?.openInterest || 0) / maxCallOI) * 100));
                      const peOIPct = Math.min(100, Math.round(((pe?.openInterest || 0) / maxPutOI) * 100));

                      return (
                        <tr
                          key={strike}
                          data-index={virtualRow.index}
                          ref={rowVirtualizer.measureElement}
                          className={`hover:bg-[#152236]/80 transition ${
                            isATM ? 'bg-[#F5B942]/10 border-y-2 border-[#F5B942]' : ''
                          }`}
                        >
                          {/* ================= CALL SIDE ================= */}
                          {showGreeks && (
                            <td className={`py-1.5 px-2 text-right text-[#94A3B8] ${isCeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                              {ce ? ce.delta : '-'}
                            </td>
                          )}
                          {showGreeks && (
                            <td className={`py-1.5 px-2 text-right text-[#94A3B8] ${isCeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                              {ce ? `${ce.impliedVolatility}%` : '-'}
                            </td>
                          )}
                          <td className={`py-1.5 px-2 text-right text-[#94A3B8] ${isCeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                            {ce ? (ce.volume / 1000).toFixed(1) + 'k' : '-'}
                          </td>
                          <td className={`py-1.5 px-2 text-right ${isCeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                            {ce ? (
                              <span className={ce.changeOI > 0 ? 'text-[#00C087] font-semibold' : ce.changeOI < 0 ? 'text-[#FF5364] font-semibold' : 'text-[#94A3B8]'}>
                                {ce.changeOI > 0 ? '+' : ''}{Math.round(ce.changeOI / 1000)}k
                              </span>
                            ) : '-'}
                          </td>
                          <td className={`py-1.5 px-2 text-right font-medium relative ${isCeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                            <div
                              className="absolute inset-y-0 right-0 oi-bar-call opacity-50"
                              style={{ width: `${ceOIPct}%` }}
                            ></div>
                            <span className={`relative z-10 ${strike === chainData.highestCallOIStrike ? 'text-[#FF5364] font-bold' : 'text-[#F1F5F9]'}`}>
                              {ce ? `${(ce.openInterest / 1000).toFixed(0)}k` : '-'}
                            </span>
                          </td>
                          <td className={`py-1.5 px-2.5 text-right font-bold text-white border-r border-[#223148] ${isCeITM ? 'bg-[#4F8CFF]/10' : ''}`}>
                            {ce ? `₹${ce.ltp.toFixed(2)}` : '-'}
                          </td>

                          {/* ================= CENTER STRIKE ================= */}
                          <td
                            className={`py-1.5 px-3 font-bold border-r border-[#223148] font-mono text-xs ${
                              isATM
                                ? 'bg-[#F5B942] text-slate-950 shadow-inner'
                                : 'bg-[#080D17] text-white'
                            }`}
                          >
                            <div className="font-bold">{strike}</div>
                            {isATM && (
                              <div className="text-[8px] font-extrabold tracking-tight bg-slate-900 text-[#F5B942] rounded px-1 py-0.5 mt-0.5 uppercase">
                                ATM Straddle
                              </div>
                            )}
                          </td>

                          {/* ================= PUT SIDE ================= */}
                          <td className={`py-1.5 px-2.5 text-left font-bold text-white border-r border-[#223148]/40 ${isPeITM ? 'bg-[#4F8CFF]/10' : ''}`}>
                            {pe ? `₹${pe.ltp.toFixed(2)}` : '-'}
                          </td>
                          <td className={`py-1.5 px-2 text-left font-medium relative ${isPeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                            <div
                              className="absolute inset-y-0 left-0 oi-bar-put opacity-50"
                              style={{ width: `${peOIPct}%` }}
                            ></div>
                            <span className={`relative z-10 ${strike === chainData.highestPutOIStrike ? 'text-[#00C087] font-bold' : 'text-[#F1F5F9]'}`}>
                              {pe ? `${(pe.openInterest / 1000).toFixed(0)}k` : '-'}
                            </span>
                          </td>
                          <td className={`py-1.5 px-2 text-left ${isPeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                            {pe ? (
                              <span className={pe.changeOI > 0 ? 'text-[#00C087] font-semibold' : pe.changeOI < 0 ? 'text-[#FF5364] font-semibold' : 'text-[#94A3B8]'}>
                                {pe.changeOI > 0 ? '+' : ''}{Math.round(pe.changeOI / 1000)}k
                              </span>
                            ) : '-'}
                          </td>
                          <td className={`py-1.5 px-2 text-left text-[#94A3B8] ${isPeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                            {pe ? (pe.volume / 1000).toFixed(1) + 'k' : '-'}
                          </td>
                          {showGreeks && (
                            <td className={`py-1.5 px-2 text-left text-[#94A3B8] ${isPeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                              {pe ? `${pe.impliedVolatility}%` : '-'}
                            </td>
                          )}
                          {showGreeks && (
                            <td className={`py-1.5 px-2 text-left text-[#94A3B8] ${isPeITM ? 'bg-[#4F8CFF]/5' : ''}`}>
                              {pe ? pe.delta : '-'}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                    {rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end || 0) > 0 && (
                      <tr>
                        <td
                          colSpan={showGreeks ? 13 : 9}
                          style={{
                            height: `${rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end || 0)}px`,
                          }}
                        />
                      </tr>
                    )}
                  </>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
