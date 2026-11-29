import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider } from './context/SocketContext';
import { MainLayout } from './components/Layout/MainLayout';

// Code-split Route Pages (Lazy loaded for instantaneous initial page render)
const DashboardPage = lazy(() => import('./pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const StocksPage = lazy(() => import('./pages/StocksPage').then(m => ({ default: m.StocksPage })));
const StockDetailPage = lazy(() => import('./pages/StockDetailPage').then(m => ({ default: m.StockDetailPage })));
const OptionChainPage = lazy(() => import('./pages/OptionChainPage').then(m => ({ default: m.OptionChainPage })));
const CorporateEventsCalendarPage = lazy(() => import('./pages/CorporateEventsCalendarPage').then(m => ({ default: m.CorporateEventsCalendarPage })));
const StockScreenerPage = lazy(() => import('./pages/StockScreenerPage').then(m => ({ default: m.StockScreenerPage })));
const NewsIntelligencePage = lazy(() => import('./pages/NewsIntelligencePage').then(m => ({ default: m.NewsIntelligencePage })));
const AlertsPage = lazy(() => import('./pages/AlertsPage').then(m => ({ default: m.AlertsPage })));
const StraddleScannerPage = lazy(() => import('./pages/StraddleScannerPage').then(m => ({ default: m.StraddleScannerPage })));

// Institutional Terminal Skeleton Fallback
const TerminalLoadingFallback = () => (
  <div className="w-full space-y-4 animate-pulse py-2">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#223148]/60">
      <div className="space-y-2">
        <div className="h-6 w-52 bg-[#111C2C] rounded"></div>
        <div className="h-3 w-80 bg-[#111C2C]/60 rounded"></div>
      </div>
      <div className="h-8 w-32 bg-[#111C2C] rounded-lg"></div>
    </div>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <div className="h-20 bg-[#111C2C] border border-[#223148]/40 rounded-lg"></div>
      <div className="h-20 bg-[#111C2C] border border-[#223148]/40 rounded-lg"></div>
      <div className="h-20 bg-[#111C2C] border border-[#223148]/40 rounded-lg"></div>
      <div className="h-20 bg-[#111C2C] border border-[#223148]/40 rounded-lg"></div>
    </div>
    <div className="h-96 bg-[#111C2C] border border-[#223148]/40 rounded-lg flex items-center justify-center">
      <div className="flex items-center space-x-2 text-[#4F8CFF] text-xs font-mono">
        <span className="w-2 h-2 rounded-full bg-[#4F8CFF] animate-ping"></span>
        <span>INITIALIZING TERMINAL MODULE...</span>
      </div>
    </div>
  </div>
);

function App() {
  return (
    <ThemeProvider>
      <Router>
        <SocketProvider>
          <MainLayout>
            <Suspense fallback={<TerminalLoadingFallback />}>
              <Routes>
                {/* Main Dashboard */}
                <Route path="/" element={<DashboardPage />} />

                {/* F&O Stocks & AMFI Categorization */}
                <Route path="/stocks" element={<StocksPage />} />
                <Route path="/stocks/large-cap" element={<StocksPage categoryFilter="large-cap" />} />
                <Route path="/stocks/mid-cap" element={<StocksPage categoryFilter="mid-cap" />} />
                <Route path="/stocks/small-cap" element={<StocksPage categoryFilter="small-cap" />} />
                <Route path="/stocks/category/:category" element={<StocksPage />} />

                {/* Individual Stock Research Terminal (8-Tab Profile) */}
                <Route path="/stocks/:symbol" element={<StockDetailPage />} />

                {/* Option Chain Viewer Matrix */}
                <Route path="/options" element={<OptionChainPage />} />

                {/* Live Option Straddle Scanner & Radar */}
                <Route path="/straddles" element={<StraddleScannerPage />} />
                <Route path="/straddle-scanner" element={<StraddleScannerPage />} />

                {/* Corporate Events & Earnings Calendar */}
                <Route path="/calendar" element={<CorporateEventsCalendarPage />} />

                {/* Multi-Factor Screener */}
                <Route path="/screener" element={<StockScreenerPage />} />

                {/* Financial News Feed */}
                <Route path="/news" element={<NewsIntelligencePage />} />

                {/* Smart Alerts */}
                <Route path="/alerts" element={<AlertsPage />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </MainLayout>
        </SocketProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
