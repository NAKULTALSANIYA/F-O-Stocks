import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  Clock,
  Server,
  Sun,
  Moon,
  Menu,
  X,
  TrendingUp,
  Layers,
} from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useTheme } from '../../context/ThemeContext';
import { searchStocks, getNotifications, markNotificationRead } from '../../services/api';
import { ProviderStatusModal } from '../Common/ProviderStatusModal';
import { PriceChange } from '../Common/PriceChange';

export const Navbar = ({
  onToggleMobileMenu,
  onToggleProviderModal,
  isProviderModalOpen,
  onToggleUniverseModal,
  totalUniverseCount,
}) => {
  const navigate = useNavigate();
  const { isConnected, liveIndices, marketStatus } = useSocket();
  const { theme, toggleTheme, isDark } = useTheme();

  const nifty = liveIndices?.nifty50;
  const sensex = liveIndices?.sensex;

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [isMarketOpen, setIsMarketOpen] = useState(true);

  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);

  // Live IST Clock & Market Status
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const istString = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setCurrentTime(istString);

      const istDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
      const day = istDate.getDay();
      const hours = istDate.getHours();
      const minutes = istDate.getMinutes();
      const timeNum = hours * 100 + minutes;

      const isWeekday = day >= 1 && day <= 5;
      const isTradingHours = timeNum >= 915 && timeNum <= 1530;
      setIsMarketOpen(isWeekday && isTradingHours);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Search debounce
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setSearchOpen(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await searchStocks(searchQuery);
        setSearchResults(res.data.data || []);
        setSearchOpen(true);
      } catch (err) {
        console.error('Search error:', err);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Notifications
  useEffect(() => {
    const loadNotifs = async () => {
      try {
        const res = await getNotifications();
        setNotifications(res.data.data || []);
      } catch (err) {
        // quiet
      }
    };
    loadNotifs();
  }, []);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut '/' to focus search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        searchRef.current?.querySelector('input')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleSelectStock = (symbol) => {
    setSearchQuery('');
    setSearchOpen(false);
    navigate(`/stocks/${symbol}`);
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      setNotifications(prev => prev.map(n => n._id === id || n.id === id ? { ...n, read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-term-bg border-b border-term-border px-3.5 py-2 flex items-center justify-between text-term-text transition-colors duration-150">
        {/* Left: Mobile Menu Toggle & Brand for Mobile */}
        <div className="flex items-center space-x-2 md:hidden">
          <button
            onClick={onToggleMobileMenu}
            className="p-1.5 rounded text-term-muted hover:text-term-text hover:bg-term-elevated transition"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/" className="font-bold text-xs tracking-wider text-term-text flex items-center space-x-1.5">
            <span className="w-5 h-5 rounded bg-[#4F8CFF] text-white flex items-center justify-center font-bold text-[10px]">
              N
            </span>
            <span>NSE OPTIONS</span>
          </Link>
        </div>

        {/* Benchmark Indices Ribbon (Desktop) */}
        <div className="hidden xl:flex items-center space-x-3 text-xs border-r border-term-border pr-4">
          <div className="flex items-center space-x-1.5 font-mono-nums">
            <span className="text-[10px] font-bold text-term-muted uppercase">NIFTY 50</span>
            <span className="font-bold text-term-text text-xs">
              {Number(nifty?.price || 25450.90).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`text-[10px] font-semibold ${Number(nifty?.pChange || 0) >= 0 ? 'text-[#00C087]' : 'text-[#FF5364]'}`}>
              {Number(nifty?.change || 0) >= 0 ? '+' : ''}{Number(nifty?.change || 0).toFixed(2)} ({Number(nifty?.pChange || 0) >= 0 ? '+' : ''}{Number(nifty?.pChange || 0).toFixed(2)}%)
            </span>
          </div>

          <span className="text-term-border">|</span>

          <div className="flex items-center space-x-1.5 font-mono-nums">
            <span className="text-[10px] font-bold text-term-muted uppercase">SENSEX</span>
            <span className="font-bold text-term-text text-xs">
              {Number(sensex?.price || 82639.69).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={`text-[10px] font-semibold ${Number(sensex?.pChange || 0) >= 0 ? 'text-[#00C087]' : 'text-[#FF5364]'}`}>
              {Number(sensex?.change || 0) >= 0 ? '+' : ''}{Number(sensex?.change || 0).toFixed(2)} ({Number(sensex?.pChange || 0) >= 0 ? '+' : ''}{Number(sensex?.pChange || 0).toFixed(2)}%)
            </span>
          </div>
        </div>

        {/* Global Instant Stock Search */}
        <div ref={searchRef} className="relative flex-1 max-w-md mx-2 sm:mx-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => searchQuery && setSearchOpen(true)}
              placeholder="Search 207 F&O symbols, names, or ISINs (Press '/' to focus)..."
              className="w-full bg-[#111C2C] border border-[#223148] rounded-md pl-9 pr-8 py-1.5 text-xs text-[#F1F5F9] placeholder-[#94A3B8]/60 focus:outline-none focus:border-[#4F8CFF] transition font-sans"
            />
            <span className="absolute right-2.5 top-2 text-[10px] font-mono text-[#94A3B8] bg-[#080D17] border border-[#223148] px-1 rounded">
              /
            </span>
          </div>

          {/* Search Dropdown */}
          {searchOpen && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-[#111C2C] border border-[#223148] rounded-lg shadow-2xl overflow-hidden z-50 max-h-80 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="p-3 text-xs text-[#94A3B8] text-center">
                  No eligible NSE F&O securities found matching "{searchQuery}"
                </div>
              ) : (
                <div className="divide-y divide-[#223148]/60">
                  {searchResults.map((stk) => (
                    <button
                      key={stk.symbol}
                      onClick={() => handleSelectStock(stk.symbol)}
                      className="w-full text-left p-2.5 hover:bg-[#152236] flex items-center justify-between transition group"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-xs text-white group-hover:text-[#4F8CFF]">
                            {stk.symbol}
                          </span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#080D17] border border-[#223148] text-[#94A3B8] uppercase">
                            {stk.marketCapCategory}
                          </span>
                          <span className="text-[10px] text-[#94A3B8] font-mono">
                            Lot: {stk.lotSize}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#94A3B8] truncate block max-w-xs mt-0.5">
                          {stk.companyName}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-xs text-white font-semibold">
                          ₹{Number(stk.currentPrice).toFixed(2)}
                        </div>
                        <PriceChange pChange={stk.pChange} showAmount={false} className="text-[10px]" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Navigation Controls */}
        <div className="flex items-center space-x-2.5">
          {/* Market Status & IST Clock */}
          {(() => {
            const effectiveOpen = marketStatus !== null && marketStatus !== undefined ? marketStatus.isOpen : isMarketOpen;
            const statusLabel = effectiveOpen
              ? 'NSE OPEN'
              : (marketStatus?.isPreMarket ? 'NSE PRE-OPEN' : 'NSE CLOSED');
            const tooltipTitle = marketStatus?.statusMessage
              ? `${marketStatus.statusMessage} • ${marketStatus.nextEvent || ''}`
              : (effectiveOpen ? 'Regular Trading Session Active' : 'Market Closed');

            return (
              <div
                className="hidden lg:flex items-center space-x-2 bg-[#111C2C] px-2.5 py-1 rounded border border-[#223148] text-xs font-mono-nums cursor-help"
                title={tooltipTitle}
              >
                <span className={`w-2 h-2 rounded-full ${effectiveOpen ? 'bg-[#00C087] live-pulse' : 'bg-slate-500'}`}></span>
                <span className={`font-semibold text-[11px] ${effectiveOpen ? 'text-[#00C087]' : 'text-slate-300'}`}>
                  {statusLabel}
                </span>
                <span className="text-[#223148]">|</span>
                <div className="flex items-center space-x-1 text-[#94A3B8] text-[11px]">
                  <Clock className="w-3 h-3 text-[#94A3B8]" />
                  <span>{currentTime || '09:15:00 AM IST'}</span>
                </div>
              </div>
            );
          })()}

          {/* Provider Feed Status (Temporarily commented out for future use) */}
          {/*
          <button
            onClick={onToggleProviderModal}
            className="hidden sm:flex items-center space-x-1 px-2 py-1 rounded bg-[#00C087]/10 border border-[#00C087]/30 hover:bg-[#00C087]/20 text-[#00C087] text-xs transition"
            title="Inspect exchange data feed provider"
          >
            <Server className="w-3 h-3" />
            <span className="text-[10px] font-mono font-bold tracking-wider uppercase">Verified Feed</span>
          </button>
          */}

          {/* Stock Universe Status Pill */}
          <button
            onClick={onToggleUniverseModal}
            className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded bg-[#4F8CFF]/10 border border-[#4F8CFF]/30 hover:bg-[#4F8CFF]/20 text-xs text-[#4F8CFF] transition font-medium"
            title="Inspect complete NSE F&O universe & AMFI categorization"
          >
            <Layers className="w-3.5 h-3.5 text-[#4F8CFF]" />
            <span className="text-[10px] font-mono font-bold tracking-wider uppercase">F&O Universe</span>
          </button>

          {/* Real-time Socket Indicator */}
          <div
            className={`w-2 h-2 rounded-full ${isConnected ? 'bg-[#00C087]' : 'bg-[#F5B942]'}`}
            title={isConnected ? 'Live WebSocket Connected' : 'Connecting to live ticker stream...'}
          ></div>

          {/* Theme Toggle (Light / Dark) */}
          <button
            onClick={toggleTheme}
            className="p-1.5 rounded-md bg-[#111C2C] border border-[#223148] text-[#94A3B8] hover:text-white transition"
            title={isDark ? 'Switch to Light Terminal Theme' : 'Switch to Dark Terminal Theme'}
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#F5B942]" /> : <Moon className="w-3.5 h-3.5 text-[#4F8CFF]" />}
          </button>

          {/* Notifications Dropdown */}
          <div ref={notifRef} className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-1.5 rounded-md bg-[#111C2C] border border-[#223148] text-[#94A3B8] hover:text-white transition relative"
              title="Notifications & Alerts"
            >
              <Bell className="w-3.5 h-3.5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#FF5364] text-[8px] font-bold text-white flex items-center justify-center font-mono">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-[#111C2C] border border-[#223148] rounded-xl shadow-2xl overflow-hidden z-50 text-[#F1F5F9]">
                <div className="p-3 border-b border-[#223148] flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Market & Event Notifications</span>
                  <span className="text-[10px] font-mono text-[#94A3B8]">{unreadCount} unread</span>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#223148]/60">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-xs text-[#94A3B8] text-center">No active notifications</div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id || n.id}
                        className={`p-3 text-xs hover:bg-[#152236] transition cursor-pointer ${
                          !n.read ? 'bg-[#4F8CFF]/5 border-l-2 border-[#4F8CFF]' : ''
                        }`}
                        onClick={() => handleMarkRead(n._id || n.id)}
                      >
                        <div className="font-semibold text-white mb-0.5">{n.title}</div>
                        <div className="text-[#94A3B8] text-[11px] line-clamp-2 leading-relaxed">{n.message}</div>
                        <div className="text-[9px] text-[#94A3B8]/80 font-mono mt-1">
                          {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Provider Status Modal */}
      <ProviderStatusModal
        isOpen={isProviderModalOpen}
        onClose={onToggleProviderModal}
        providerData={{
          activeProvider: 'Built-in Verified F&O Provider',
          isLiveConnected: false,
          configuredProviders: {
            builtinVerified: true,
            upstox: false,
            zerodhaKite: false,
            dhan: false,
          },
        }}
      />
    </>
  );
};
