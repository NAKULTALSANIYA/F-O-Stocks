import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { MainLayout } from './components/Layout/MainLayout';

// Pages
import { DashboardPage } from './pages/DashboardPage';
import { StocksPage } from './pages/StocksPage';
import { StockDetailPage } from './pages/StockDetailPage';
import { OptionChainPage } from './pages/OptionChainPage';
import { CorporateEventsCalendarPage } from './pages/CorporateEventsCalendarPage';
import { StockScreenerPage } from './pages/StockScreenerPage';
import { NewsIntelligencePage } from './pages/NewsIntelligencePage';
import { WatchlistPage } from './pages/WatchlistPage';
import { AlertsPage } from './pages/AlertsPage';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <AuthProvider>
          <SocketProvider>
            <MainLayout>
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

                {/* Corporate Events & Earnings Calendar */}
                <Route path="/calendar" element={<CorporateEventsCalendarPage />} />

                {/* Multi-Factor Screener */}
                <Route path="/screener" element={<StockScreenerPage />} />

                {/* Financial News Feed */}
                <Route path="/news" element={<NewsIntelligencePage />} />

                {/* Trader Watchlists */}
                <Route path="/watchlist" element={<WatchlistPage />} />

                {/* Smart Alerts */}
                <Route path="/alerts" element={<AlertsPage />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </MainLayout>
          </SocketProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;
