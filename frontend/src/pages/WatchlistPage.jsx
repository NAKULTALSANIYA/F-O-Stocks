import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Plus,
  Trash2,
} from 'lucide-react';
import { getWatchlists, createWatchlist, deleteWatchlist, updateWatchlist, getStocks } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { PriceChange } from '../components/Common/PriceChange';
import { MarketCapBadge } from '../components/Common/StockBadge';

export const WatchlistPage = () => {
  const [watchlists, setWatchlists] = useState([]);
  const [activeListIndex, setActiveListIndex] = useState(0);
  const [allStocks, setAllStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Watchlist Form
  const [newListName, setNewListName] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [addStockSymbol, setAddStockSymbol] = useState('');

  const { latestTicks } = useSocket();

  const loadData = async () => {
    try {
      setLoading(true);
      const [wlRes, stRes] = await Promise.all([
        getWatchlists(),
        getStocks({ limit: 100 }),
      ]);
      setWatchlists(wlRes.data.data || []);
      setAllStocks(stRes.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    try {
      await createWatchlist({ name: newListName.trim(), symbols: [] });
      setNewListName('');
      setCreateOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteList = async (id) => {
    try {
      await deleteWatchlist(id);
      setActiveListIndex(0);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddStock = async () => {
    if (!addStockSymbol) return;
    const currentList = watchlists[activeListIndex];
    if (!currentList) return;

    const symbols = Array.from(new Set([...(currentList.symbols || []), addStockSymbol.toUpperCase()]));
    try {
      await updateWatchlist(currentList._id || currentList.id, { symbols });
      setAddStockSymbol('');
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveStock = async (symToRemove) => {
    const currentList = watchlists[activeListIndex];
    if (!currentList) return;

    const symbols = (currentList.symbols || []).filter((s) => s !== symToRemove);
    try {
      await updateWatchlist(currentList._id || currentList.id, { symbols });
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const activeList = watchlists[activeListIndex] || null;
  const activeStockObjects = activeList
    ? (activeList.symbols || []).map((sym) => {
        const found = allStocks.find((s) => s.symbol === sym);
        return found || { symbol: sym, companyName: sym, currentPrice: 0, pChange: 0, marketCapCategory: 'F&O', totalOI: 0 };
      })
    : [];

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#223148] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
            <Bookmark className="w-5 h-5 text-[#4F8CFF]" />
            <span>Trader Watchlists</span>
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Organize personal F&O portfolios, earnings focus lists, and option volume triggers with live ticker streaming
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-[#4F8CFF]/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Watchlist</span>
        </button>
      </div>

      {/* Create Watchlist Modal */}
      {createOpen && (
        <div className="p-3.5 rounded-lg bg-[#111C2C] border border-[#223148] max-w-md">
          <h3 className="text-xs font-bold text-white mb-2 font-mono uppercase tracking-wider">Create New Watchlist</h3>
          <form onSubmit={handleCreateList} className="flex items-center space-x-2">
            <input
              type="text"
              required
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="e.g. Earnings Plays, Heavyweights"
              className="flex-1 bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
            />
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white rounded-md text-xs font-bold uppercase tracking-wider"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-2.5 py-1.5 text-[#94A3B8] hover:text-white text-xs"
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Retrieving watchlists..." />
      ) : watchlists.length === 0 ? (
        <EmptyState
          title="No Watchlists Created"
          message="Create your first watchlist to monitor targeted F&O underlyings."
          action={
            <button
              onClick={() => setCreateOpen(true)}
              className="px-3 py-1.5 bg-[#4F8CFF] text-white rounded-md text-xs font-bold uppercase"
            >
              Create Watchlist
            </button>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {/* Watchlist Tabs */}
          <div className="flex items-center justify-between border-b border-[#223148] pb-2 font-mono">
            <div className="flex items-center space-x-2 overflow-x-auto">
              {watchlists.map((wl, idx) => (
                <button
                  key={wl._id || wl.id || idx}
                  onClick={() => setActiveListIndex(idx)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                    activeListIndex === idx
                      ? 'bg-[#4F8CFF] text-white'
                      : 'bg-[#111C2C] text-[#94A3B8] hover:text-white border border-[#223148]'
                  }`}
                >
                  {wl.name} ({wl.symbols?.length || 0})
                </button>
              ))}
            </div>

            {watchlists.length > 1 && activeList && (
              <button
                onClick={() => handleDeleteList(activeList._id || activeList.id)}
                className="text-xs text-[#FF5364] hover:underline flex items-center space-x-1"
                title="Delete active watchlist"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete List</span>
              </button>
            )}
          </div>

          {/* Add Stock to Active List */}
          <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3 flex items-center space-x-2 text-xs">
            <select
              value={addStockSymbol}
              onChange={(e) => setAddStockSymbol(e.target.value)}
              className="bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#4F8CFF]"
            >
              <option value="">Select F&O stock to add...</option>
              {allStocks.map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.symbol} ({s.companyName})
                </option>
              ))}
            </select>
            <button
              onClick={handleAddStock}
              className="px-3 py-1.5 rounded-md bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white text-xs font-bold uppercase tracking-wider"
            >
              Add Security
            </button>
          </div>

          {/* Table */}
          {activeStockObjects.length === 0 ? (
            <EmptyState title="Watchlist is Empty" message="Select a security above to add it to this list." />
          ) : (
            <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse font-mono-nums">
                <thead>
                  <tr className="bg-[#0D1523] border-b border-[#223148] text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider font-mono">
                    <th className="py-2.5 px-3.5">Symbol</th>
                    <th className="py-2.5 px-3">AMFI Cap</th>
                    <th className="py-2.5 px-3 text-right">LTP (₹)</th>
                    <th className="py-2.5 px-3 text-right">Change</th>
                    <th className="py-2.5 px-3 text-right">Lot Size</th>
                    <th className="py-2.5 px-3 text-right">Open Interest</th>
                    <th className="py-2.5 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#223148]/60">
                  {activeStockObjects.map((stk) => {
                    const live = latestTicks[stk.symbol] || stk;
                    return (
                      <tr key={stk.symbol} className="hover:bg-[#152236]/60 transition">
                        <td className="py-2.5 px-3.5">
                          <Link to={`/stocks/${stk.symbol}`} className="font-bold text-xs text-white hover:text-[#4F8CFF] block font-sans">
                            {stk.symbol}
                          </Link>
                          <span className="text-[10px] text-[#94A3B8] block font-normal font-sans">{stk.companyName}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <MarketCapBadge category={stk.marketCapCategory} />
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-white">
                          ₹{Number(live.price || live.currentPrice).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <PriceChange change={live.change} pChange={live.pChange} />
                        </td>
                        <td className="py-2.5 px-3 text-right text-slate-300">{stk.lotSize}</td>
                        <td className="py-2.5 px-3 text-right text-white">
                          {stk.totalOI ? (stk.totalOI / 100000).toFixed(1) + 'L' : '-'}
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <Link
                              to={`/options?symbol=${stk.symbol}`}
                              className="text-[10px] text-[#4F8CFF] hover:underline font-bold uppercase"
                            >
                              Chain
                            </Link>
                            <button
                              onClick={() => handleRemoveStock(stk.symbol)}
                              className="text-[#94A3B8] hover:text-[#FF5364] p-1"
                              title="Remove from list"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
