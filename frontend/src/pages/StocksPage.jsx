import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  Search,
  ArrowUpDown,
  Calendar,
  Activity,
  ArrowRight,
  Clock,
  PlusCircle,
  X,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { getStocks, addStock } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LoadingSpinner, TableSkeleton, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange, CompactNumber } from '../components/Common/PriceChange';
import { MarketCapBadge, OptionActiveBadge } from '../components/Common/StockBadge';

export const StocksPage = ({ categoryFilter = null }) => {
  const { category: paramCategory } = useParams();
  const navigate = useNavigate();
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
  const [pageSize, setPageSize] = useState('all'); // '25', '50', '100', 'all'

  // Add Stock Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    symbol: '',
    companyName: '',
    marketCapCategory: 'Mid Cap',
    currentPrice: '',
    lotSize: '',
    sector: '',
    isin: '',
  });
  const [addLoading, setAddLoading] = useState(false);
  const [addSuccessMsg, setAddSuccessMsg] = useState('');
  const [addErrorMsg, setAddErrorMsg] = useState('');

  const { latestTicks } = useSocket();

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!addForm.symbol.trim() || !addForm.companyName.trim() || !addForm.currentPrice) {
      setAddErrorMsg('Symbol, company name, and current price are required.');
      return;
    }
    try {
      setAddLoading(true);
      setAddErrorMsg('');
      const res = await addStock({
        ...addForm,
        symbol: addForm.symbol.toUpperCase().trim(),
        currentPrice: Number(addForm.currentPrice),
        lotSize: Number(addForm.lotSize) || 500,
      });
      const created = res.data.data;
      setStocks(prev => [created, ...prev.filter(s => s.symbol !== created.symbol)]);
      setAddSuccessMsg(`Stock ${created.symbol} added & verified successfully!`);
      setTimeout(() => {
        setAddSuccessMsg('');
        setIsAddModalOpen(false);
        setAddForm({
          symbol: '',
          companyName: '',
          marketCapCategory: 'Mid Cap',
          currentPrice: '',
          lotSize: '',
          sector: '',
          isin: '',
        });
      }, 1500);
    } catch (err) {
      setAddErrorMsg(err.response?.data?.message || err.message || 'Failed to add stock');
    } finally {
      setAddLoading(false);
    }
  };

  useEffect(() => {
    setActiveTab(effectiveCategory || 'all');
    setCurrentPage(1);
  }, [effectiveCategory]);

  useEffect(() => {
    const fetchStocks = async () => {
      try {
        setLoading(true);
        const params = {
          limit: 500,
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

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    if (tab === 'all') {
      navigate('/stocks');
    } else {
      navigate(`/stocks/${tab}`);
    }
  };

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
    if (activeTab && activeTab !== 'all') {
      const target = activeTab.toLowerCase().replace(/[\s\-_]+/g, '');
      const sCat = (stock.marketCapCategory || '').toLowerCase().replace(/[\s\-_]+/g, '');
      const match = (target.includes('large') && sCat.includes('large')) ||
                    (target.includes('mid') && sCat.includes('mid')) ||
                    (target.includes('small') && sCat.includes('small')) ||
                    target === sCat;
      if (!match) return false;
    }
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

  // Virtualization & Pagination calculation
  const isAll = pageSize === 'all';
  const numericPageSize = isAll ? filteredStocks.length : Number(pageSize);
  const totalPages = isAll ? 1 : Math.ceil(filteredStocks.length / numericPageSize) || 1;
  const displayedStocks = isAll
    ? filteredStocks
    : filteredStocks.slice((currentPage - 1) * numericPageSize, currentPage * numericPageSize);

  const tableContainerRef = useRef(null);
  const rowVirtualizer = useVirtualizer({
    count: displayedStocks.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => 52,
    overscan: 10,
  });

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

        {/* Header Right Actions: AMFI Tab Buttons & Add Stock */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center space-x-1 bg-[#111C2C] p-1 rounded-lg border border-[#223148] text-xs font-mono">
            <button
              onClick={() => handleTabChange('all')}
              className={`px-3 py-1.5 rounded font-medium transition ${
                activeTab === 'all' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              All F&O
            </button>
            <button
              onClick={() => handleTabChange('large-cap')}
              className={`px-3 py-1.5 rounded font-medium transition ${
                activeTab === 'large-cap' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Large Cap (Top 100)
            </button>
            <button
              onClick={() => handleTabChange('mid-cap')}
              className={`px-3 py-1.5 rounded font-medium transition ${
                activeTab === 'mid-cap' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Mid Cap (101-250)
            </button>
            <button
              onClick={() => handleTabChange('small-cap')}
              className={`px-3 py-1.5 rounded font-medium transition ${
                activeTab === 'small-cap' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Small Cap (251+)
            </button>
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-[#00C087] hover:bg-[#00A874] text-white text-xs font-semibold shadow-md shadow-[#00C087]/20 transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Add Stock</span>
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
        ) : displayedStocks.length === 0 ? (
          <EmptyState
            title="No Matching F&O Securities"
            message="No active derivative contracts match your current filter parameters."
          />
        ) : (
          <div
            ref={tableContainerRef}
            className="overflow-x-auto max-h-[680px] overflow-y-auto"
          >
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 bg-[#0D1523] border-b border-[#223148] text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider font-mono select-none shadow-sm">
                <tr>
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
                {rowVirtualizer.getVirtualItems().length > 0 && (
                  <>
                    {rowVirtualizer.getVirtualItems()[0]?.start > 0 && (
                      <tr>
                        <td
                          colSpan={10}
                          style={{ height: `${rowVirtualizer.getVirtualItems()[0].start}px` }}
                        />
                      </tr>
                    )}
                    {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                      const stock = displayedStocks[virtualRow.index];
                      if (!stock) return null;
                      const live = latestTicks[stock.symbol] || stock;
                      return (
                        <tr
                          key={stock.symbol}
                          data-index={virtualRow.index}
                          ref={rowVirtualizer.measureElement}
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
                              {stock.companyName} • <span className="font-mono text-slate-500">{stock.isin}</span>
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
                    {rowVirtualizer.getTotalSize() - (rowVirtualizer.getVirtualItems()[rowVirtualizer.getVirtualItems().length - 1]?.end || 0) > 0 && (
                      <tr>
                        <td
                          colSpan={10}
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
        )}

        {/* Institutional Table Controls & Virtualization Status */}
        <div className="p-2.5 bg-[#0D1523] border-t border-[#223148] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#94A3B8] font-mono">
          <div className="flex items-center space-x-2">
            <span>
              {isAll
                ? `Showing all ${displayedStocks.length} F&O securities (Virtualized 60 FPS)`
                : `Showing ${(currentPage - 1) * numericPageSize + 1} to ${Math.min(currentPage * numericPageSize, filteredStocks.length)} of ${filteredStocks.length}`}
            </span>
            {isAll && (
              <span className="hidden sm:inline-flex items-center space-x-1 px-1.5 py-0.5 rounded bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30 text-[10px] font-bold">
                <Zap className="w-3 h-3" />
                <span>Virtual Render</span>
              </span>
            )}
          </div>

          <div className="flex items-center space-x-3">
            {/* View Mode / Rows per page selector */}
            <div className="flex items-center space-x-1.5 text-[11px]">
              <span>Rows:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-[#111C2C] border border-[#223148] rounded px-2 py-1 text-white text-[11px] focus:outline-none focus:border-[#4F8CFF]"
              >
                <option value="25">25 / page</option>
                <option value="50">50 / page</option>
                <option value="100">100 / page</option>
                <option value="all">All (Virtualized)</option>
              </select>
            </div>

            {/* Pagination buttons when not in 'all' mode */}
            {!isAll && totalPages > 1 && (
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
            )}
          </div>
        </div>
      </div>

      {/* Add Stock Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111C2C] border border-[#223148] rounded-xl max-w-lg w-full p-5 shadow-2xl relative text-[#F1F5F9]">
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute top-4 right-4 text-[#94A3B8] hover:text-white p-1 rounded-md transition"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-2.5 mb-4">
              <div className="p-2 rounded-lg bg-[#00C087]/15 text-[#00C087] border border-[#00C087]/30">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Register New F&O Stock</h3>
                <p className="text-[11px] text-[#94A3B8]">Add a verified equity underlying with derivative contract specifications</p>
              </div>
            </div>

            {addSuccessMsg && (
              <div className="mb-4 p-2.5 rounded bg-[#00C087]/15 border border-[#00C087]/30 text-[#00C087] text-xs font-semibold flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{addSuccessMsg}</span>
              </div>
            )}

            {addErrorMsg && (
              <div className="mb-4 p-2.5 rounded bg-[#FF5364]/15 border border-[#FF5364]/30 text-[#FF5364] text-xs font-semibold">
                {addErrorMsg}
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                    NSE Symbol *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ZOMATO"
                    value={addForm.symbol}
                    onChange={(e) => setAddForm({ ...addForm, symbol: e.target.value.toUpperCase() })}
                    className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white font-mono uppercase focus:outline-none focus:border-[#4F8CFF]"
                  />
                </div>

                <div>
                  <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                    ISIN Code (NSDL/CDSL)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. INE758T01015"
                    value={addForm.isin}
                    onChange={(e) => setAddForm({ ...addForm, isin: e.target.value.toUpperCase() })}
                    className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white font-mono uppercase focus:outline-none focus:border-[#4F8CFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                  Company Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Zomato Limited"
                  value={addForm.companyName}
                  onChange={(e) => setAddForm({ ...addForm, companyName: e.target.value })}
                  className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                    AMFI Market Cap *
                  </label>
                  <select
                    value={addForm.marketCapCategory}
                    onChange={(e) => setAddForm({ ...addForm, marketCapCategory: e.target.value })}
                    className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white focus:outline-none focus:border-[#4F8CFF]"
                  >
                    <option value="Large Cap">Large Cap (Top 100)</option>
                    <option value="Mid Cap">Mid Cap (101-250)</option>
                    <option value="Small Cap">Small Cap (251+)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                    Current Price (₹) *
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    required
                    placeholder="e.g. 268.50"
                    value={addForm.currentPrice}
                    onChange={(e) => setAddForm({ ...addForm, currentPrice: e.target.value })}
                    className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white font-mono focus:outline-none focus:border-[#4F8CFF]"
                  />
                </div>

                <div>
                  <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                    Lot Size
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 2400"
                    value={addForm.lotSize}
                    onChange={(e) => setAddForm({ ...addForm, lotSize: e.target.value })}
                    className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white font-mono focus:outline-none focus:border-[#4F8CFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider mb-1 font-mono">
                  Industry / Sector
                </label>
                <input
                  type="text"
                  placeholder="e.g. Online Food Delivery & Quick Commerce"
                  value={addForm.sector}
                  onChange={(e) => setAddForm({ ...addForm, sector: e.target.value })}
                  className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2 border-t border-[#223148] mt-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 rounded-md text-[#94A3B8] hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="flex items-center space-x-1.5 px-4 py-1.5 rounded-md bg-[#00C087] hover:bg-[#00A874] text-white font-bold tracking-wide uppercase transition disabled:opacity-50 text-xs shadow-md shadow-[#00C087]/20"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{addLoading ? 'Verifying & Adding...' : 'Add & Verify Stock'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
