import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  Filter,
  Search,
  ExternalLink,
  Clock,
  ChevronLeft,
  ChevronRight,
  List,
  Grid,
  Table as TableIcon,
  CheckCircle2,
} from 'lucide-react';
import { getEvents } from '../services/api';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';
import { VerificationBadge } from '../components/Common/StockBadge';

export const CorporateEventsCalendarPage = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters & Views
  const [viewMode, setViewMode] = useState('timeline'); // 'timeline', 'calendar', 'table'
  const [categoryFilter, setCategoryFilter] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        const params = { limit: 100 };
        if (categoryFilter) params.category = categoryFilter;
        if (timeframe) params.timeframe = timeframe;
        if (statusFilter) params.status = statusFilter;
        if (search) params.symbol = search;

        const res = await getEvents(params);
        setEvents(res.data.data || []);
      } catch (err) {
        setError(err.message || 'Failed to load corporate events');
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [categoryFilter, timeframe, statusFilter, search]);

  const filteredEvents = events.filter((ev) => {
    if (search) {
      const q = search.toUpperCase();
      return (
        ev.symbol.includes(q) ||
        ev.companyName.toUpperCase().includes(q) ||
        ev.title.toUpperCase().includes(q)
      );
    }
    return true;
  });

  // Helper for Days Remaining calculation
  const getDaysRemaining = (targetDate) => {
    const now = new Date();
    const eventD = new Date(targetDate);
    const diffTime = eventD - now;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return 'Concluded';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#223148] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
            <CalendarIcon className="w-5 h-5 text-[#4F8CFF]" />
            <span>Corporate Events & Disclosure Calendar</span>
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Verified chronological schedule of earnings releases, board meetings, dividends, record dates, and corporate actions
          </p>
        </div>

        {/* 3 View Mode Switcher */}
        <div className="flex items-center space-x-1 bg-[#111C2C] p-1 rounded-lg border border-[#223148] text-xs font-mono">
          <button
            onClick={() => setViewMode('timeline')}
            className={`flex items-center space-x-1 px-3 py-1.5 rounded font-medium transition ${
              viewMode === 'timeline' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Timeline</span>
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center space-x-1 px-3 py-1.5 rounded font-medium transition ${
              viewMode === 'calendar' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center space-x-1 px-3 py-1.5 rounded font-medium transition ${
              viewMode === 'table' ? 'bg-[#4F8CFF] text-white shadow' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            <TableIcon className="w-3.5 h-3.5" />
            <span>Table View</span>
          </button>
        </div>
      </div>

      {/* Filter and Date Bar */}
      <div className="bg-[#111C2C] border border-[#223148] rounded-lg p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by symbol (e.g. RELIANCE)..."
            className="w-full bg-[#080D17] border border-[#223148] rounded-md pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Time Horizons</option>
            <option value="today">Today</option>
            <option value="7days">Next 7 Days</option>
            <option value="15days">Next 15 Days</option>
            <option value="30days">Next 30 Days</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Event Categories</option>
            <option value="Quarterly Results">Quarterly Results</option>
            <option value="Interim Dividend">Dividends</option>
            <option value="Board Meeting">Board Meetings</option>
            <option value="Bonus Issue">Bonus & Stock Splits</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-xs text-[#94A3B8] focus:outline-none focus:border-[#4F8CFF]"
          >
            <option value="">All Statuses</option>
            <option value="Confirmed">Confirmed Only</option>
            <option value="Tentative / Expected">Tentative / Expected</option>
          </select>

          {(search || categoryFilter || timeframe || statusFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setCategoryFilter('');
                setTimeframe('');
                setStatusFilter('');
              }}
              className="text-xs text-[#FF5364] hover:underline px-2 py-1 font-semibold"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Content Render */}
      {loading ? (
        <LoadingSpinner text="Retrieving corporate calendar..." />
      ) : filteredEvents.length === 0 ? (
        <EmptyState title="No Events Found" message="Try expanding your date range or removing event filters." />
      ) : viewMode === 'timeline' ? (
        /* TIMELINE VIEW */
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-hidden">
          <div className="divide-y divide-[#223148]/60">
            {filteredEvents.map((event) => {
              const eventDateObj = new Date(event.eventDate);
              return (
                <div
                  key={event._id || event.title}
                  className="p-4 hover:bg-[#152236]/50 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/stocks/${event.symbol}`}
                        className="font-bold text-sm text-[#4F8CFF] hover:underline"
                      >
                        {event.symbol}
                      </Link>
                      <span className="text-xs text-white font-medium">{event.companyName}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#080D17] border border-[#223148] text-[#94A3B8] font-mono">
                        {event.eventCategory}
                      </span>
                      <VerificationBadge status={event.verificationStatus} />
                    </div>

                    <h3 className="text-xs font-semibold text-white leading-snug">{event.title}</h3>
                    <p className="text-[11px] text-[#94A3B8] leading-relaxed max-w-3xl">
                      {event.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[10px] text-[#94A3B8] pt-0.5 font-mono">
                      <span>Source: <strong className="text-white">{event.officialSource}</strong></span>
                      {event.dividendAmount && (
                        <span className="text-[#00C087] font-bold">
                          Dividend: ₹{event.dividendAmount} / Share
                        </span>
                      )}
                      {event.exDate && (
                        <span>Ex-Date: <strong className="text-white">{new Date(event.exDate).toLocaleDateString('en-IN')}</strong></span>
                      )}
                      {event.recordDate && (
                        <span>Record Date: <strong className="text-white">{new Date(event.recordDate).toLocaleDateString('en-IN')}</strong></span>
                      )}
                    </div>
                  </div>

                  <div className="md:text-right shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-[#223148]">
                    <div className="text-sm font-bold font-mono-nums text-[#00C087] flex items-center md:justify-end space-x-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#00C087]" />
                      <span>{eventDateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    </div>
                    <span className="text-[10px] font-mono font-semibold text-[#F5B942] bg-[#F5B942]/10 px-2 py-0.5 rounded mt-1 inline-block">
                      {getDaysRemaining(event.eventDate)}
                    </span>
                    <div className="mt-2">
                      <a
                        href={event.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#4F8CFF] hover:underline text-[11px] inline-flex items-center font-medium"
                      >
                        <span>Official Filing</span>
                        <ExternalLink className="w-2.5 h-2.5 ml-1" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : viewMode === 'calendar' ? (
        /* CALENDAR GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredEvents.map((event) => (
            <div
              key={event._id || event.title}
              className="bg-[#111C2C] border border-[#223148] rounded-lg p-3.5 flex flex-col justify-between hover:border-[#4F8CFF]/50 transition"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <Link to={`/stocks/${event.symbol}`} className="font-bold text-sm text-[#4F8CFF] hover:underline">
                    {event.symbol}
                  </Link>
                  <VerificationBadge status={event.verificationStatus} />
                </div>
                <div className="text-[10px] text-purple-400 font-mono font-semibold mb-1 uppercase tracking-wider">{event.eventCategory}</div>
                <h3 className="text-xs font-semibold text-white mb-1.5 leading-snug">{event.title}</h3>
                <p className="text-[11px] text-[#94A3B8] line-clamp-2 leading-relaxed">{event.description}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#223148] flex items-center justify-between text-xs font-mono">
                <span className="text-[#00C087] font-bold">
                  {new Date(event.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </span>
                <span className="text-[#F5B942] font-semibold text-[10px]">
                  {getDaysRemaining(event.eventDate)}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-mono-nums">
            <thead>
              <tr className="bg-[#0D1523] border-b border-[#223148] text-[#94A3B8] text-[10px] font-bold uppercase tracking-wider font-mono">
                <th className="py-2.5 px-3.5">Symbol</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Title & Description</th>
                <th className="py-2.5 px-3 text-right">Event Date</th>
                <th className="py-2.5 px-3 text-right">Countdown</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3.5 text-right">Filing</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#223148]/60">
              {filteredEvents.map((event) => (
                <tr key={event._id || event.title} className="hover:bg-[#152236]/60 transition">
                  <td className="py-2.5 px-3.5 font-bold text-white">
                    <Link to={`/stocks/${event.symbol}`} className="hover:text-[#4F8CFF]">
                      {event.symbol}
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 text-[#94A3B8] font-mono text-[11px]">{event.eventCategory}</td>
                  <td className="py-2.5 px-3 text-white max-w-md truncate font-sans text-xs">
                    {event.title}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#00C087] font-bold">
                    {new Date(event.eventDate).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#F5B942] font-semibold">
                    {getDaysRemaining(event.eventDate)}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <VerificationBadge status={event.verificationStatus} />
                  </td>
                  <td className="py-2.5 px-3.5 text-right">
                    <a
                      href={event.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#4F8CFF] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5 inline" />
                    </a>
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
