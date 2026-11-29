import React, { useState } from 'react';
import { X, Calendar, Plus, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { createEvent } from '../../services/api';

export const AddEventModal = ({ isOpen, onClose, onEventAdded }) => {
  const [symbol, setSymbol] = useState('');
  const [category, setCategory] = useState('Quarterly Results');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState('2026-12-15');
  const [fiscalPeriod, setFiscalPeriod] = useState('Q3 FY27');
  const [importance, setImportance] = useState('High');
  const [dividendAmount, setDividendAmount] = useState('');
  const [ratio, setRatio] = useState('');
  const [recordDate, setRecordDate] = useState('');
  const [exDate, setExDate] = useState('');
  const [filingReference, setFilingReference] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!symbol || !title || !eventDate) {
      setError('Symbol, Title, and Event Date are required.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const payload = {
        symbol: symbol.trim().toUpperCase(),
        eventCategory: category,
        title: title.trim(),
        description: description.trim() || title.trim(),
        eventDate,
        fiscalPeriod,
        importance,
        dividendAmount: dividendAmount ? parseFloat(dividendAmount) : undefined,
        ratio: ratio ? ratio.trim() : undefined,
        recordDate: recordDate || undefined,
        exDate: exDate || undefined,
        filingReference: filingReference.trim() || undefined,
      };

      const res = await createEvent(payload);
      if (res.data?.success) {
        onEventAdded && onEventAdded(res.data.data);
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to add corporate event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="bg-[#111C2C] border border-[#223148] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#223148] bg-[#0D1523]">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-md bg-[#4F8CFF]/15 text-[#4F8CFF]">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Add New Corporate Disclosure / Event</h3>
              <p className="text-[10px] text-[#94A3B8]">
                Broadcasts official SEBI Regulation 29/30 filing to Atlas & updates stock catalysts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-[#94A3B8] hover:text-white hover:bg-[#152236] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto flex-1 text-xs font-mono">
          {error && (
            <div className="p-2.5 rounded bg-[#FF5364]/10 border border-[#FF5364]/30 text-[#FF5364] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                Stock Symbol *
              </label>
              <input
                type="text"
                placeholder="e.g. RELIANCE, TCS"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                required
                className="w-full bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF] uppercase"
              />
            </div>

            <div>
              <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                Event Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-white focus:outline-none focus:border-[#4F8CFF]"
              >
                <option value="Quarterly Results">Quarterly Results</option>
                <option value="Interim Dividend">Interim Dividend</option>
                <option value="Board Meeting">Board Meeting</option>
                <option value="Bonus Issue">Bonus Issue</option>
                <option value="Stock Split">Stock Split</option>
                <option value="Material Action">Material Action</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
              Event Title / Agenda *
            </label>
            <input
              type="text"
              placeholder="e.g. Board Meeting for Q3 FY27 Results & Interim Dividend"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
            />
          </div>

          <div>
            <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
              Description / Notes
            </label>
            <textarea
              rows="2"
              placeholder="Details regarding agenda, dividend yield expectation, or filing details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
            ></textarea>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                Event Date *
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                required
                className="w-full bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-white focus:outline-none focus:border-[#4F8CFF]"
              />
            </div>

            <div>
              <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                Fiscal Period
              </label>
              <input
                type="text"
                value={fiscalPeriod}
                onChange={(e) => setFiscalPeriod(e.target.value)}
                placeholder="Q3 FY27"
                className="w-full bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-white focus:outline-none focus:border-[#4F8CFF]"
              />
            </div>

            <div>
              <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                Priority
              </label>
              <select
                value={importance}
                onChange={(e) => setImportance(e.target.value)}
                className="w-full bg-[#080D17] border border-[#223148] rounded-md px-2.5 py-1.5 text-white focus:outline-none focus:border-[#4F8CFF]"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
              </select>
            </div>
          </div>

          {(category.includes('Dividend') || category.includes('Bonus') || category.includes('Split')) && (
            <div className="grid grid-cols-3 gap-3 p-3 bg-[#080D17] border border-[#223148] rounded-lg">
              {category.includes('Dividend') ? (
                <div>
                  <label className="block text-[#00C087] text-[10px] uppercase font-bold mb-1">
                    Dividend (₹ / Share)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    placeholder="12.50"
                    value={dividendAmount}
                    onChange={(e) => setDividendAmount(e.target.value)}
                    className="w-full bg-[#111C2C] border border-[#223148] rounded-md px-2.5 py-1 text-white focus:outline-none focus:border-[#00C087]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-purple-400 text-[10px] uppercase font-bold mb-1">
                    Ratio (e.g. 1:1, 1:5)
                  </label>
                  <input
                    type="text"
                    placeholder="1:1"
                    value={ratio}
                    onChange={(e) => setRatio(e.target.value)}
                    className="w-full bg-[#111C2C] border border-[#223148] rounded-md px-2.5 py-1 text-white focus:outline-none focus:border-purple-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                  Ex-Date
                </label>
                <input
                  type="date"
                  value={exDate}
                  onChange={(e) => setExDate(e.target.value)}
                  className="w-full bg-[#111C2C] border border-[#223148] rounded-md px-2.5 py-1 text-white focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>

              <div>
                <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
                  Record Date
                </label>
                <input
                  type="date"
                  value={recordDate}
                  onChange={(e) => setRecordDate(e.target.value)}
                  className="w-full bg-[#111C2C] border border-[#223148] rounded-md px-2.5 py-1 text-white focus:outline-none focus:border-[#4F8CFF]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-[#94A3B8] text-[10px] uppercase font-bold mb-1">
              SEBI Regulation / Filing Reference
            </label>
            <input
              type="text"
              placeholder="e.g. NSE-LODR-REG29-20261201-0088"
              value={filingReference}
              onChange={(e) => setFilingReference(e.target.value)}
              className="w-full bg-[#080D17] border border-[#223148] rounded-md px-3 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-[#4F8CFF]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end space-x-2 border-t border-[#223148]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-[#223148] text-xs text-[#94A3B8] hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center space-x-1.5 px-4 py-1.5 rounded-md bg-[#4F8CFF] hover:bg-[#3B76E1] text-xs font-bold text-white transition disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{loading ? 'Recording Filing...' : 'Publish Corporate Disclosure'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
