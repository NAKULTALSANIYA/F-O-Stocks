import React, { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Search,
  Filter,
  ArrowUpDown,
  ExternalLink,
  Layers,
  Calendar,
  Activity,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { getStocks } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LoadingSpinner, TableSkeleton, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange, CompactNumber } from '../components/Common/PriceChange';
import { MarketCapBadge, OptionActiveBadge } from '../components/Common/StockBadge';

export const StocksPage = ({ categoryFilter = null }) => {
  const { category: paramCategory } = useParams();
  const effectiveCategory = categoryFilter || paramCategory;

  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filter & Search states
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState(effectiveCategory || 'all');
  const [liquidity, setLiquidity] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [sortBy, setSortBy] = useState('marketCap');
  const [sortOrder, setSortOrder] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  const { latestTicks } = useSocket();

  useEffect(() => {
    if (effectiveCategory) {
      setActiveTab(effectiveCategory);
    }
  }, [effectiveCategory]);

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        setLoading(true);
        const params = {
          limit: 100,
          sort: sortBy,
          order: sortOrder,
        };

        if (activeTab && activeTab !== 'all') {
          params.category = activeTab;
        }
        if (liquidity) params.liquidity = liquidity;
        if (search) params.search = search;

        const res = await getStocks(params);
        setStocks(res.data.data || []);
      } catch (err) {
        setError(err.message || 'Failed to fetch F&O stocks');
      } finally {
        setLoading(false);
      }
    };

    fetchStocks();
  }, [activeTab, liquidity, sortBy, sortOrder]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  // Local filtering
  const filteredStocks = stocks.filter((stock) => {
    if (search) {
      const q = search.toUpperCase();
      const match = stock.symbol.includes(q) || stock.companyName.toUpperCase().includes(q) || stock.isin.includes(q);
      if (!match) return false;
    }
    if (eventFilter === 'results' && !stock.hasUpcomingResults) return false;
    if (eventFilter === 'dividends' && !stock.hasUpcomingDividend) return false;
    if (eventFilter === 'boardMeet' && !stock.hasUpcomingBoardMeeting) return false;
    return true;
  });

  // Pagination calculation
  const totalPages = Math.ceil(filteredStocks.length / itemsPerPage) || 1;
  const paginatedStocks = filteredStocks.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#223148] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
            <span>F&O Stock Universe</span>
            <span className="text-xs px-2 py-0.5 rounded bg-[#4F8CFF]/15 text-[#4F8CFF] border border-[#4F8CFF]/30 font-mono font-bold">
              {filteredStocks.length} Securities
            </span>
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Explore every eligible NSE stock derivative and its corporate intelligence
          </p>
        </div>

        {/* AMFI Tab Buttons */}
        <div className="flex items-center space-x-1 bg-[#111C2C] p-1 rounded-lg border border-[#223148] text-xs font-mono">
          <button
            onClick={() => { setActiveTab('all'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded font-medium transition ${
              activeTab === 'all' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            All F&O
          </button>
          <button
            onClick={() => { setActiveTab('large-cap'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded font-medium transition ${
              activeTab === 'large-cap' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Large Cap (Top 100)
          </button>
          <button
            onClick={() => { setActiveTab('mid-cap'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded font-medium transition ${
              activeTab === 'mid-cap' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Mid Cap (101-250)
          </button>
          <button
            onClick={() => { setActiveTab('small-cap'); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded font-medium transition ${
              activeTab === 'small-cap' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Small Cap (251+)
          </button>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3 flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            placeholder="Search symbol, company, ISIN..."
            className="w-full bg-[#080D17] border border-[#223148] rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={liquidity}
            onChange={(e) => { setLiquidity(e.target.value); setCurrentPage(1); }}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Liquidity Levels</option>
            <option value="high">High Liquidity</option>
            <option value="medium">Medium Liquidity</option>
          </select>

          <select
            value={eventFilter}
            onChange={(e) => { setEventFilter(e.target.value); setCurrentPage(1); }}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Corporate Events</option>
            <option value="results">Quarterly Results Announced</option>
            <option value="dividends">Upcoming Dividends</option>
            <option value="boardMeet">Upcoming Board Meets</option>
          </select>

          {(search || liquidity || eventFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setLiquidity('');
                setEventFilter('');
                setCurrentPage(1);
              }}
              className="text-xs text-[#FF5364] hover:underline px-2 py-1 font-semibold"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Main Stock Data Table */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-hidden">
        {loading ? (
          <TableSkeleton rows={12} cols={10} />
        ) : paginatedStocks.length === 0 ? (
          <EmptyState
            title="No Matching F&O Securities"
            message="No active derivative contracts match your current filter parameters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#0D1523] border-b border-[#223148] text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider font-mono sticky top-0 z-10 select-none">
                  <th className="py-2.5 px-3.5 cursor-pointer" onClick={() => handleSort('symbol')}>
                    <div className="flex items-center space-x-1">
                      <span>Stock & Symbol</span>
                      <ArrowUpDown className="w-3 h-3 text-[#94A3B8]/60" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3">AMFI Cap</th>
                  <th className="py-2.5 px-3 text-right cursor-pointer" onClick={() => handleSort('currentPrice')}>
                    <div className="flex items-center justify-end space-x-1">
                      <span>LTP (₹)</span>
                      <ArrowUpDown className="w-3 h-3 text-[#94A3B8]/60" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-right cursor-pointer" onClick={() => handleSort('pChange')}>
                    <div className="flex items-center justify-end space-x-1">
                      <span>Change %</span>
                      <ArrowUpDown className="w-3 h-3 text-[#94A3B8]/60" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-center">Options</th>
                  <th className="py-2.5 px-3 text-right">Lot Size</th>
                  <th className="py-2.5 px-3 text-right cursor-pointer" onClick={() => handleSort('totalOI')}>
                    <div className="flex items-center justify-end space-x-1">
                      <span>Open Interest</span>
                      <ArrowUpDown className="w-3 h-3 text-[#94A3B8]/60" />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-right">PCR / Pain</th>
                  <th className="py-2.5 px-3">Corporate Radar</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#223148]/60 font-medium">
                {paginatedStocks.map((stock) => {
                  const live = latestTicks[stock.symbol] || stock;
                  return (
                    <tr
                      key={stock.symbol}
                      className="hover:bg-[#152236]/60 transition group cursor-pointer"
                    >
                      {/* Stock & Symbol */}
                      <td className="py-2.5 px-3.5">
                        <Link
                          to={`/stocks/${stock.symbol}`}
                          className="font-bold text-xs text-white group-hover:text-[#4F8CFF] transition block"
                        >
                          {stock.symbol}
                        </Link>
                        <span className="text-[10px] text-[#94A3B8] truncate max-w-xs block font-normal">
                          {stock.companyName}
                        </span>
                      </td>

                      {/* Cap Category */}
                      <td className="py-2.5 px-3">
                        <MarketCapBadge category={stock.marketCapCategory} />
                        <span className="text-[9px] text-[#94A3B8] font-mono block mt-0.5">
                          ₹{(stock.marketCap / 1000).toFixed(1)}k Cr
                        </span>
                      </td>

                      {/* LTP */}
                      <td className="py-2.5 px-3 text-right font-mono-nums font-bold text-white text-xs">
                        ₹{Number(live.price || live.currentPrice).toFixed(2)}
                      </td>

                      {/* Change % */}
                      <td className="py-2.5 px-3 text-right">
                        <PriceChange
                          change={live.change !== undefined ? live.change : stock.change}
                          pChange={live.pChange !== undefined ? live.pChange : stock.pChange}
                          showAmount={true}
                          className="text-[11px]"
                        />
                      </td>

                      {/* CE / PE availability */}
                      <td className="py-2.5 px-3 text-center">
                        <OptionActiveBadge ce={stock.activeCE} pe={stock.activePE} />
                      </td>

                      {/* Lot size */}
                      <td className="py-2.5 px-3 text-right font-mono-nums text-slate-300">
                        {stock.lotSize}
                      </td>

                      {/* Open Interest */}
                      <td className="py-2.5 px-3 text-right font-mono-nums text-[#F1F5F9]">
                        {(stock.totalOI / 100000).toFixed(1)}L
                      </td>

                      {/* PCR & Max Pain */}
                      <td className="py-2.5 px-3 text-right font-mono-nums">
                        <span className="text-white font-semibold">{stock.pcr}</span>
                        <span className="text-[9px] text-[#94A3B8] block">
                          ₹{stock.maxPain}
                        </span>
                      </td>

                      {/* Corporate Radar Tag */}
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

                      {/* Quick Action Links */}
                      <td className="py-2.5 px-3.5 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          <Link
                            to={`/stocks/${stock.symbol}`}
                            className="px-2 py-0.5 rounded bg-[#080D17] hover:bg-[#152236] border border-[#223148] text-[#4F8CFF] text-[10px] font-semibold transition"
                          >
                            Terminal
                          </Link>
                          <Link
                            to={`/options?symbol=${stock.symbol}`}
                            className="px-2 py-0.5 rounded bg-[#4F8CFF]/15 hover:bg-[#4F8CFF] text-[#4F8CFF] hover:text-white border border-[#4F8CFF]/30 text-[10px] font-semibold transition"
                          >
                            Chain
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Compact Pagination Bar */}
        {filteredStocks.length > itemsPerPage && (
          <div className="p-2.5 bg-[#0D1523] border-t border-[#223148] flex items-center justify-between text-xs text-[#94A3B8] font-mono">
            <span>
              Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredStocks.length)} of {filteredStocks.length}
            </span>
            <div className="flex items-center space-x-1">
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                className="px-2.5 py-1 rounded bg-[#111C2C] border border-[#223148] text-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-2 text-white">
                Page {currentPage} of {totalPages}
              </span>
              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                className="px-2.5 py-1 rounded bg-[#111C2C] border border-[#223148] text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
