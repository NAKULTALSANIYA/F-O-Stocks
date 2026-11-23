# NSE Stock Options Intelligence Platform

A modern, responsive, high-fidelity financial research web application designed for Indian stock market traders trading National Stock Exchange (NSE) individual equity derivatives (F&O).

The platform tracks all eligible NSE stocks that have active option contracts, categorizes them into **Large Cap**, **Mid Cap**, and **Small Cap** based on official **AMFI** classifications, and delivers verified corporate event intelligence (Quarterly Results, Board Meetings, Dividends, Ex-Dates, Record Dates, SEBI Filings, and Financial News).

---

## 🌟 Key Features

### 1. Market Dashboard
- **Active F&O Intelligence**: Live tracking across Large, Mid, and Small Cap segments.
- **Corporate Events Radar**: Tabbed radar for upcoming Q3/Q4 Results, Board Meetings, Interim/Final Dividends, and Regulation 30 Announcements.
- **Top F&O Movers & OI Leaders**: Gainers, losers, and highest Open Interest concentration with Put-Call Ratio (PCR).
- **Financial News Wire**: Tagged with impact level (High/Medium/Low) and transparent algorithmic sentiment classification.

### 2. Stock Categorization Module
- Categorizes eligible NSE individual F&O stocks using official AMFI semi-annual market-cap classification:
  - **Large Cap**: AMFI Rank 1 - 100 (e.g. RELIANCE, TCS, HDFCBANK, INFY, BHARTIARTL)
  - **Mid Cap**: AMFI Rank 101 - 250 (e.g. COFORGE, VOLTAS, POLYCAB, PERSISTENT, LUPIN)
  - **Small Cap**: AMFI Rank 251+ with active F&O contracts (e.g. GNFC, DELTACORP, RBLBANK, BSOFT)
- Verification of active **Call (CE)** and **Put (PE)** contract listing.
- Dedicated view routes: `/stocks`, `/stocks/large-cap`, `/stocks/mid-cap`, `/stocks/small-cap`.

### 3. Full Option Chain Matrix
- European-style options pricing with **Black-Scholes Model** calculation for Implied Volatility (IV) and Greeks (Delta, Theta, Gamma, Vega).
- **Key Metrics**: Underlying spot price, ATM strike indicator, Put-Call Ratio (PCR), Max Pain Strike, and Call Resistance / Put Support OI markers.
- Distinct visual shading for **In-the-Money (ITM)** and **Out-of-the-Money (OTM)** options.
- Expiry date dropdown with standard NSE Thursday monthly expiries.
- Clear data provider status banner.

### 4. Corporate Events Intelligence & Calendar
- Dedicated chronological timeline & calendar grid (`/calendar`).
- Events tracked:
  - Quarterly Results (Q1, Q2, Q3, Q4) & Annual Results
  - Board Meetings with agenda details
  - Interim & Final Dividends with Ex-Date and Record Date
  - Bonus issues (e.g. 1:1) and Stock Splits
- Verification status tags: **Confirmed** vs **Tentative / Expected**.
- Direct links to official exchange announcements.

### 5. Individual Stock Research Terminal (8 Tabs)
Any stock (e.g., `/stocks/RELIANCE`) opens an 8-tab comprehensive terminal:
1. **Overview**: Key financial statistics, day range, contract specifications, and upcoming event summary.
2. **Option Chain**: Interactive option chain for the stock.
3. **Results**: Results schedule with fiscal periods and verification status.
4. **Dividends**: Historical and declared dividend records.
5. **Corporate Events**: Board meeting intimations, AGMs, EGMs, and bonus issues.
6. **Announcements**: SEBI Regulation 30 disclosures and official filings.
7. **News**: Stock-specific news with publisher and impact tagging.
8. **OI & Technicals**: Recharts interactive bar chart comparing Call OI vs Put OI across strikes.

### 6. Multi-Factor Stock Screener
- Screen stocks simultaneously across:
  - AMFI Market Cap (Large, Mid, Small)
  - Option Availability (CE, PE, Both)
  - Option Liquidity (High, Medium, Low)
  - Upcoming Corporate Events (Results, Dividends, Board Meetings)
  - Momentum & Price Action (Gainers, Losers, High OI)

### 7. Watchlists & Smart Alerts
- Custom trader watchlists with real-time price & OI updates.
- Configurable smart alerts for results dates, board meetings, and high-impact news.
- Real-time notification updates via **Socket.IO**.

---

## 🏗️ Architecture & Technology Stack

```
fno-intelligence-platform/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB connection & resilient MemoryStore fallback
│   │   ├── controllers/     # Modular Express controllers
│   │   ├── models/          # 11 Mongoose Schemas (User, Stock, FOContract, etc.)
│   │   ├── providers/       # Provider-independent data layer (Built-in, Upstox, Kite, Dhan)
│   │   ├── routes/          # REST API route modules
│   │   ├── services/        # Business logic & seed data management
│   │   ├── jobs/            # Node-cron background sync scheduler
│   │   ├── utils/           # Black-Scholes Greeks engine & response formatters
│   │   └── middleware/      # JWT auth protection & error handling
│   ├── server.js            # Express 5 & Socket.IO server
│   └── testDirect.js        # Automated API integration test suite
│
├── frontend/
│   ├── src/
│   │   ├── components/      # Common UI (StockBadge, PriceChange, Loading, Modals)
│   │   ├── context/         # AuthContext (JWT & Guest) & SocketContext (WebSocket)
│   │   ├── pages/           # Dashboard, Stocks, OptionChain, StockDetail, Calendar, Screener, etc.
│   │   ├── services/        # Axios API client
│   │   └── index.css        # Tailwind CSS v4 styling & dark financial theme
│   └── vite.config.js       # Vite configuration with API & WebSocket proxy
```

### Backend:
- Node.js & Express.js (v5)
- MongoDB & Mongoose (with high-fidelity in-memory persistence fallback)
- JWT Authentication & BCrypt
- Socket.IO for real-time WebSocket tick updates and alert pushes
- Node-cron for background event, news, and quote sync jobs

### Frontend:
- React 19 & Vite 8
- Tailwind CSS v4
- React Router DOM
- Axios & Socket.IO Client
- Recharts (Analytics visualizations)
- Lucide React (Financial icon system)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+)
- npm (v9+)
- MongoDB (optional - the server runs with built-in verified persistence fallback if MongoDB is not running locally)

### Setup & Installation

1. **Clone the repository and enter directory**:
   ```bash
   cd "F&O Stocks"
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `backend/.env`:
   ```bash
   cp backend/.env.example backend/.env
   ```

3. **Start the Backend Server**:
   ```bash
   cd backend
   npm run dev
   ```
   *The backend server will start on `http://localhost:5001`.*

4. **Start the Frontend Application**:
   In another terminal:
   ```bash
   cd frontend
   npm run dev
   ```
   *The frontend dashboard will be available on `http://localhost:5173`.*

---

## 🧪 Testing

Run the automated backend test suite:
```bash
npm run test:backend
# or: cd backend && node testDirect.js
```
*All 13 core controllers, routes, option pricing calculations, and seed services will execute with detailed pass/fail reporting.*

---

## 🔒 Market Data & Exchange Licensing Notice

The platform follows a **provider-independent integration architecture**. It can be connected to licensed broker feeds (Upstox API v2, Zerodha Kite Connect, Dhan HQ) via environment variables. When external commercial credentials are not configured, the platform operates in **Verified Feed Mode** using authentic NSE F&O securities, official ISINs, AMFI categories, and Black-Scholes Greeks calculation without fabricating false market data.
