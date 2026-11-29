import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  BellRing,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { getAlerts, createAlert, deleteAlert, getStocks } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { LoadingSpinner, EmptyState } from '../components/Common/LoadingSpinner';

export const AlertsPage = () => {
  const [alerts, setAlerts] = useState([]);
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [alertType, setAlertType] = useState('RESULTS_DATE');

  const { liveAlerts } = useSocket();

  const loadData = async () => {
    try {
      setLoading(true);
      const [alRes, stRes] = await Promise.all([
        getAlerts(),
        getStocks({ limit: 500 }),
      ]);
      setAlerts(alRes.data.data || []);
      setStocks(stRes.data.data || []);
      if (stRes.data.data?.length > 0) setSelectedSymbol(stRes.data.data[0].symbol);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createAlert({
        symbol: selectedSymbol,
        title: `${selectedSymbol} ${alertType.replace('_', ' ')} Monitor`,
        alertType,
        conditionOperator: 'TRIGGER_ON_EVENT',
      });
      setCreateOpen(false);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteAlert(id);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#223148] pb-3.5">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center space-x-2">
            <BellRing className="w-5 h-5 text-[#4F8CFF]" />
            <span>Smart Corporate & Option Alerts</span>
          </h1>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Automated event triggers notifying you of results announcements, board meetings, and regulatory filings
          </p>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-[#4F8CFF]/20"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Alert</span>
        </button>
      </div>

      {/* Create Alert Form */}
      {createOpen && (
        <div className="p-4 rounded-lg bg-[#111C2C] border border-[#223148] max-w-lg space-y-3">
          <h3 className="text-xs font-bold text-white font-mono uppercase tracking-wider">Configure Trigger Alert</h3>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[#94A3B8] mb-1 font-mono text-[10px] uppercase">Target Security</label>
                <select
                  value={selectedSymbol}
                  onChange={(e) => setSelectedSymbol(e.target.value)}
                  className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white font-mono text-xs focus:outline-none focus:border-[#4F8CFF]"
                >
                  {stocks.map((s) => (
                    <option key={s.symbol} value={s.symbol}>
                      {s.symbol}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#94A3B8] mb-1 font-mono text-[10px] uppercase">Trigger Condition</label>
                <select
                  value={alertType}
                  onChange={(e) => setAlertType(e.target.value)}
                  className="w-full bg-[#080D17] border border-[#223148] rounded-md p-2 text-white text-xs focus:outline-none focus:border-[#4F8CFF]"
                >
                  <option value="RESULTS_DATE">Quarterly / Annual Results</option>
                  <option value="BOARD_MEETING">Board Meeting Scheduled</option>
                  <option value="DIVIDEND">Dividend & Ex-Date</option>
                  <option value="HIGH_IMPACT_NEWS">High-Impact News</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-3 py-1.5 text-[#94A3B8] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-[#4F8CFF] hover:bg-[#3B7BF6] text-white rounded-md font-bold uppercase tracking-wider text-xs"
              >
                Save Alert
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live WebSocket Alert Trigger Banner */}
      {liveAlerts.length > 0 && (
        <div className="p-3.5 rounded-lg bg-[#00C087]/15 border border-[#00C087]/30 text-xs text-[#00C087]">
          <div className="font-bold flex items-center space-x-1.5 mb-1 text-[#00C087] font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Recent Live Alert Notification:</span>
          </div>
          <div className="space-y-1">
            {liveAlerts.slice(0, 3).map((la, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px] font-mono">
                <span>
                  <strong>{la.symbol}</strong>: {la.alertTitle} - {la.eventTitle}
                </span>
                <span className="text-[#94A3B8]">
                  {new Date(la.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alerts List */}
      {loading ? (
        <LoadingSpinner text="Loading active alerts..." />
      ) : alerts.length === 0 ? (
        <EmptyState title="No Active Alerts" message="Create an alert to monitor corporate dates." />
      ) : (
        <div className="bg-[#111C2C] border border-[#223148] rounded-lg overflow-hidden">
          <div className="divide-y divide-[#223148]/60">
            {alerts.map((al) => (
              <div
                key={al._id || al.id}
                className="p-3.5 flex items-center justify-between hover:bg-[#152236]/50 transition text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <Link to={`/stocks/${al.symbol}`} className="font-bold text-sm text-[#4F8CFF] hover:underline font-mono">
                      {al.symbol}
                    </Link>
                    <span className="px-1.5 py-0.2 rounded bg-[#080D17] border border-[#223148] text-[#94A3B8] text-[9px] font-mono font-bold">
                      {al.alertType}
                    </span>
                    <span className="text-[9px] text-[#00C087] bg-[#00C087]/15 border border-[#00C087]/30 px-1.5 py-0.2 rounded font-mono font-bold">
                      ACTIVE
                    </span>
                  </div>
                  <h4 className="font-medium text-white font-sans">{al.title}</h4>
                </div>

                <div className="flex items-center space-x-4">
                  <span className="text-[10px] text-[#94A3B8] font-mono">
                    {new Date(al.createdAt || Date.now()).toLocaleDateString('en-IN')}
                  </span>
                  <button
                    onClick={() => handleDelete(al._id || al.id)}
                    className="p-1 text-[#94A3B8] hover:text-[#FF5364] transition"
                    title="Delete alert"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
