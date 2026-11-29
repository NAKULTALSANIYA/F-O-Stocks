import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { getStocks } from '../services/api';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange } from '../components/Common/PriceChange';
import { MarketCapBadge } from '../components/Common/StockBadge';

export const StockScreenerPage = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Multi-factor Filter states
  const [selectedCap, setSelectedCap] = useState('ALL');
  const [selectedOption, setSelectedOption] = useState('BOTH');
  const [selectedLiquidity, setSelectedLiquidity] = useState('ALL');
  const [eventFilter, setEventFilter] = useState('ALL');
  const [marketFilter, setMarketFilter] = useState('ALL');

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        setLoading(true);
        const res = await getStocks({ limit: 500 });
        setStocks(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStocks();
  }, []);

  const filteredStocks = stocks.filter((stock) => {
    if (selectedCap !== 'ALL' && stock.marketCapCategory !== selectedCap) return false;
    if (selectedOption === 'CE' && !stock.activeCE) return false;
    if (selectedOption === 'PE' && !stock.activePE) return false;
    if (selectedLiquidity !== 'ALL' && stock.liquidityRating !== selectedLiquidity) return false;
    if (eventFilter === 'RESULTS' && !stock.hasUpcomingResults) return false;
    if (eventFilter === 'DIVIDEND' && !stock.hasUpcomingDividend) return false;
    if (eventFilter === 'BOARD' && !stock.hasUpcomingBoardMeeting) return false;
    if (marketFilter === 'GAINERS' && stock.pChange <= 0) return false;
    if (marketFilter === 'LOSERS' && stock.pChange >= 0) return false;
    if (marketFilter === 'HIGH_OI' && stock.totalOI < 10000000) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="border-b border-[#223148] pb-3.5">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
          <SlidersHorizontal className="w-5 h-5 text-[#4F8CFF]" />
          <span>Advanced NSE F&O Stock Screener</span>
        </h1>
        <p className="text-xs text-[#94A3B8] mt-0.5">
          Multi-dimensional filter scanning F&O securities across AMFI Market-Cap, Option Liquidity, Corporate Radar, and Momentum
        </p>
      </div>

      {/* Filter Matrix Card */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3.5 space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {/* 1. Market Cap */}
          <div>
            <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
              AMFI Market Cap
            </label>
            <select
              value={selectedCap}
              onChange={(e) => setSelectedCap(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white text-xs focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">All Market Caps</option>
              <option value="Large Cap">Large Cap (Top 100)</option>
              <option value="Mid Cap">Mid Cap (101-250)</option>
              <option value="Small Cap">Small Cap (251+)</option>
            </select>
          </div>

          {/* 2. Option Availability */}
          <div>
            <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
              Option Contracts
            </label>
            <select
              value={selectedOption}
              onChange={(e) => setSelectedOption(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white text-xs focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="BOTH">Active CE & PE (Straddle Tradable)</option>
              <option value="CE">Call Options Active</option>
              <option value="PE">Put Options Active</option>
            </select>
          </div>

          {/* 3. Option Liquidity */}
          <div>
            <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
              Liquidity Rating
            </label>
            <select
              value={selectedLiquidity}
              onChange={(e) => setSelectedLiquidity(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white text-xs focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">All Liquidity Levels</option>
              <option value="High">High Liquidity Only</option>
              <option value="Medium">Medium Liquidity Only</option>
            </select>
          </div>

          {/* 4. Upcoming Events */}
          <div>
            <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
              Corporate Action
            </label>
            <select
              value={eventFilter}
              onChange={(e) => setEventFilter(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white text-xs focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">Any Corporate Status</option>
              <option value="RESULTS">Quarterly Results Scheduled</option>
              <option value="DIVIDEND">Upcoming Dividends</option>
              <option value="BOARD">Board Meeting Scheduled</option>
            </select>
          </div>

          {/* 5. Market Momentum */}
          <div>
            <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
              Momentum / OI
            </label>
            <select
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white text-xs focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="ALL">All Price Actions</option>
              <option value="GAINERS">Price Gainers (&gt; 0%)</option>
              <option value="LOSERS">Price Losers (&lt; 0%)</option>
              <option value="HIGH_OI">High Open Interest (&gt; 1 Cr)</option>
            </select>
          </div>
        </div>

        {/* Screener Summary Bar */}
        <div className="pt-2.5 border-t border-[#223148] flex items-center justify-between text-xs">
          <span className="text-[#94A3B8] font-mono">
            Screened Securities:{' '}
            <strong className="text-[#00C087] font-bold text-sm">{filteredStocks.length} Stocks</strong>
          </span>

          <button
            onClick={() => {
              setSelectedCap('ALL');
              setSelectedOption('BOTH');
              setSelectedLiquidity('ALL');
              setEventFilter('ALL');
              setMarketFilter('ALL');
            }}
            className="text-[#94A3B8] hover:text-white underline text-xs font-semibold"
          >
            Reset All Filters
          </button>
        </div>
      </div>

      {/* Screened Table */}
      {loading ? (
        <LoadingSpinner text="Applying multi-factor filters across F&O universe..." />
      ) : filteredStocks.length === 0 ? (
        <EmptyState title="No Securities Matched" message="Adjust the filter parameters to widen scan results." />
      ) : (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#0D1523] border-b border-[#223148] text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider font-mono">
                <th className="py-2.5 px-3.5">Symbol & Name</th>
                <th className="py-2.5 px-3">AMFI Cap</th>
                <th className="py-2.5 px-3 text-right">LTP (₹)</th>
                <th className="py-2.5 px-3 text-right">Change</th>
                <th className="py-2.5 px-3 text-right">Lot Size</th>
                <th className="py-2.5 px-3 text-right">Total OI</th>
                <th className="py-2.5 px-3 text-right">PCR</th>
                <th className="py-2.5 px-3">Corporate Events</th>
                <th className="py-2.5 px-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#223148]/60 font-medium">
              {filteredStocks.map((stock) => (
                <tr key={stock.symbol} className="hover:bg-[#152236]/60 transition group">
                  <td className="py-2.5 px-3.5">
                    <Link to={`/stocks/${stock.symbol}`} className="font-bold text-xs text-white group-hover:text-[#4F8CFF] transition block">
                      {stock.symbol}
                    </Link>
                    <span className="text-[10px] text-[#94A3B8] truncate max-w-xs block font-normal">{stock.companyName}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <MarketCapBadge category={stock.marketCapCategory} />
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-white">
                    ₹{stock.currentPrice.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <PriceChange change={stock.change} pChange={stock.pChange} />
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-nums text-slate-300">{stock.lotSize}</td>
                  <td className="py-2.5 px-3 text-right font-mono-nums text-white">
                    {(stock.totalOI / 100000).toFixed(1)}L
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-nums text-[#00C087] font-semibold">{stock.pcr}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {stock.hasUpcomingResults && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 font-semibold">
                          Q3 Results
                        </span>
                      )}
                      {stock.hasUpcomingDividend && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30 font-semibold">
                          Dividend
                        </span>
                      )}
                      {stock.hasUpcomingBoardMeeting && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-purple-500/15 text-purple-400 border border-purple-500/30 font-semibold">
                          Board Meet
                        </span>
                      )}
                      {!stock.hasUpcomingResults && !stock.hasUpcomingDividend && !stock.hasUpcomingBoardMeeting && (
                        <span className="text-[10px] text-[#94A3B8]/60">-</span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3.5 text-right">
                    <Link
                      to={`/stocks/${stock.symbol}`}
                      className="px-2.5 py-1 rounded bg-[#4F8CFF]/15 hover:bg-[#4F8CFF] text-[#4F8CFF] hover:text-white border border-[#4F8CFF]/30 text-[10px] font-semibold transition inline-flex items-center space-x-1"
                    >
                      <span>Research</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
