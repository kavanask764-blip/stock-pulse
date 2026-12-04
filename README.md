# STOCKPULSE — Indian Live Stock Market Intelligence Platform

A full-stack Indian equity market intelligence web platform supporting **NSE (National Stock Exchange)** and **BSE (Bombay Stock Exchange)** with real-time WebSocket updates, interactive TradingView Lightweight Charts, multi-company comparison, personalised watchlists, custom price alerts, Indian financial news aggregation, and MongoDB persistence.

---

## Features

- **Home Market Dashboard**:
  - Live/Delayed/Demo overview cards for **NIFTY 50**, **SENSEX**, **BANK NIFTY**, and **NIFTY IT** with interactive mini-charts.
  - Market breadth summary (Advancing, Declining, Unchanged, Sentiment indicator).
  - Top 5 Gainers, Top 5 Losers, Most Active Stocks by Volume, and Latest Financial News.
- **Dedicated NSE & BSE Market Pages**:
  - Searchable, sector-filterable, and sortable equity directories (`Price`, `% Change`, `Volume`, `Market Cap`).
  - Inline comparison multi-select and one-click Watchlist addition.
- **Stock Details & Interactive Charting**:
  - TradingView Lightweight Charts with **Candlestick + Volume Histogram** and **Line/Area** views.
  - Timeframes: `1D`, `1W`, `1M`, `3M`, `6M`, `1Y`, `5Y`.
  - Open, Previous Close, Day High/Low, 52-Week High/Low range bars, Volume, Market Cap, P/E Ratio.
- **Personalised Multi-Watchlist**:
  - Create multiple named watchlists, add/remove NSE & BSE stocks, track mini-charts and WebSocket price updates, persisted in MongoDB.
- **Stock Comparison**:
  - Side-by-side normalized `% return` performance chart and fundamental metrics table for up to 4 stocks.
- **Custom Price Alerts & WebSocket Notifications**:
  - Alerts for `Price rises above`, `Price falls below`, `Percentage increase`, and `Percentage decrease`, evaluated server-side and pushed via WebSocket (`/ws`) as toast notifications.
- **Market News**:
  - Aggregates Indian financial RSS feeds (Economic Times, LiveMint, Moneycontrol) with category filtering (`Markets`, `NSE & BSE`, `Company News`, `Macro & RBI`).
- **Authentication & Dark/Light Themes**:
  - JWT authentication with `bcryptjs` password hashing, user profile preferences, and institutional Dark/Light theme switching.
- **Transparent Data Mode Labeling**:
  - Strictly distinguishes **`LIVE`**, **`DELAYED`**, and **`DEMO`** feeds in both API responses and UI badges. Never labels delayed or simulated data as live.

---

## Project Folder Structure

```text
stockmarket/
├── .env.example
├── package.json
├── README.md
├── client/                         # React + TypeScript + Vite + Tailwind CSS
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── App.tsx
│       ├── main.tsx
│       ├── index.css
│       ├── components/
│       │   ├── AlertToasts.tsx
│       │   ├── ComparisonChart.tsx
│       │   ├── DataFeedBadge.tsx
│       │   ├── Header.tsx
│       │   ├── Layout.tsx
│       │   ├── MiniSparkline.tsx
│       │   ├── StockChart.tsx
│       │   └── StockTable.tsx
│       ├── context/
│       │   ├── AuthContext.tsx
│       │   ├── MarketStreamContext.tsx
│       │   └── ThemeContext.tsx
│       ├── pages/
│       │   ├── AlertsPage.tsx
│       │   ├── AuthPages.tsx
│       │   ├── ComparePage.tsx
│       │   ├── ExchangeMarketPage.tsx
│       │   ├── HomePage.tsx
│       │   ├── NewsPage.tsx
│       │   ├── StockDetailPage.tsx
│       │   └── WatchlistPage.tsx
│       ├── services/
│       │   └── api.ts
│       ├── types/
│       │   └── market.ts
│       └── utils/
│           └── formatters.ts
└── server/                         # Node.js + Express + TypeScript + ws + Mongoose
    ├── package.json
    ├── tsconfig.json
    └── src/
        ├── index.ts
        ├── config/
        │   ├── db.ts
        │   └── env.ts
        ├── data/
        │   └── indianStocks.ts
        ├── middleware/
        │   └── auth.ts
        ├── models/
        │   ├── Alert.ts
        │   ├── PriceHistory.ts
        │   ├── User.ts
        │   └── Watchlist.ts
        ├── routes/
        │   ├── alerts.ts
        │   ├── auth.ts
        │   ├── market.ts
        │   ├── news.ts
        │   ├── stocks.ts
        │   └── watchlist.ts
        ├── services/
        │   ├── alertEngine.ts
        │   ├── marketDataService.ts
        │   ├── newsService.ts
        │   ├── storageService.ts
        │   └── wsServer.ts
        └── types/
            └── market.ts
```

---

## Installation & Running Locally

### Prerequisites
- **Node.js** >= 20.x
- **MongoDB** (Local Community Server or MongoDB Atlas URI)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the root directory (or `server/.env`):
```bash
cp .env.example .env
```
Edit `.env` and set `MONGODB_URI`, `JWT_SECRET`, and any optional market data API keys.
> Note: In `NODE_ENV=development`, if a local MongoDB server is not running yet, STOCKPULSE logs a warning and temporarily falls back to a local file store at `server/.data/store.json` so you can explore the app immediately. In production (`NODE_ENV=production`), MongoDB is strictly required.

### 3. Run in Development Mode
Starts both the Express/WebSocket backend (`http://localhost:5000`) and Vite React frontend (`http://localhost:5173`):
```bash
npm run dev
```

### 4. Production Build
```bash
npm run build
npm run start
```

---

## Deploying on Vercel

The repository root [vercel.json](./vercel.json) configures one Vercel Project
with three services:

| App | Root Directory | Vercel framework |
| --- | --- | --- |
| STOCKPULSE frontend | `client` | Vite |
| STOCKPULSE API | `server` | Express |
| CropConnect | `cropconnect` | Next.js |

The public rewrites route `/api/*` to the STOCKPULSE API, `/cropconnect/*` to
CropConnect, and all remaining paths to the STOCKPULSE frontend. The exact
`/cropconnect` path is also routed to CropConnect. Its Next.js base path and
browser API/image URLs are configured to work under that prefix. The API
entrypoint is `server/src/index.ts`; it exports the Express app for Vercel
Functions while retaining the existing HTTP/WebSocket server for local
development. If `crops.example.com` is added as a domain for this Vercel
Project, the same routes apply there, so CropConnect remains under
`/cropconnect` rather than taking over the hostname root. Configure
`NEXT_PUBLIC_APP_URL` as `https://crops.example.com` in the Vercel environment
if that custom host should be used in CropConnect metadata.
CropConnect dashboard role checks run in Node.js layouts rather than Next.js
Edge middleware, which Vercel Services does not support.

The STOCKPULSE frontend uses relative `/api/*` URLs, which work through the
public rewrite in production and the Vite proxy in local development. No
service binding is needed: the browser calls the public route, and bindings
are for server-side service-to-service requests.

### STOCKPULSE API environment variables

Configure these environment variables for the Vercel Project:

- `MONGODB_URI` — a production MongoDB connection string (required).
- `JWT_SECRET` — a strong, unique secret.
- `CLIENT_ORIGIN` — the exact public origin for this Vercel Project.
- Optional data-provider variables such as `MARKET_DATA_MODE` and
  `TWELVE_DATA_API_KEY`.

The API runs as a Vercel Function. Vercel supports WebSockets, but this app's
current WebSocket server and polling loop are started by its local HTTP-server
bootstrap, which is intentionally skipped on Vercel. REST endpoints work there;
the live WebSocket updates and periodic alert evaluation do not. To enable
realtime features, deploy them on a persistent WebSocket-capable host or adapt
them to Vercel WebSocket Functions with shared state and a scheduled update
mechanism. If using a separate WebSocket host, set `VITE_WS_URL` in the
frontend build environment to its `wss://.../ws` endpoint.

---

## Obtaining & Configuring Market Data API Credentials

STOCKPULSE supports multiple data modes controlled by `MARKET_DATA_MODE` in `.env`:

1. **Yahoo Finance Delayed Feed (`MARKET_DATA_MODE=auto` or `yahoo`)**:
   - Works without an API key when outbound internet is available.
   - Fetches real NSE (`.NS`) and BSE (`.BO`) quotes, indices (`^NSEI`, `^BSESN`, `^NSEBANK`, `^CNXIT`), and historical OHLCV candles.
   - Automatically labelled **`DELAYED`** in the UI and API responses.
2. **Twelve Data (`MARKET_DATA_MODE=twelve` + `TWELVE_DATA_API_KEY`)**:
   - Register at https://twelvedata.com to obtain an API key with NSE/BSE coverage.
   - Add `TWELVE_DATA_API_KEY=your_key` to `.env` (never place keys in `client/`).
3. **Demo Mode (`MARKET_DATA_MODE=demo`, or automatic offline fallback)**:
   - Used when `MARKET_DATA_MODE=demo` or external providers are unreachable/rate-limited.
   - Clearly tagged **`DEMO MODE`** across the header banner, index cards, stock details, and WebSocket ticks.

---

## REST API & WebSocket Documentation

### Health
- `GET /api/health` — Service, MongoDB, and active market data feed status.

### Authentication
- `POST /api/auth/register` — Register user `{ name, email, password }`
- `POST /api/auth/login` — Authenticate `{ email, password }` -> returns JWT
- `POST /api/auth/logout` — Logout session
- `GET /api/auth/me` — Current user profile (Bearer token)
- `PUT /api/auth/profile` — Update name & preferences (`theme`, `defaultExchange`)

### Market & Equities
- `GET /api/market/overview` — NIFTY 50, SENSEX, BANK NIFTY, NIFTY IT, market breadth, top gainers/losers/active
- `GET /api/market/nse?q=&sector=&sort=&order=` — NSE stocks directory
- `GET /api/market/bse?q=&sector=&sort=&order=` — BSE stocks directory
- `GET /api/stocks?q=&exchange=` — Search stocks across NSE & BSE
- `GET /api/stocks/gainers?limit=5&exchange=NSE` — Top percentage gainers
- `GET /api/stocks/losers?limit=5&exchange=NSE` — Top percentage losers
- `GET /api/stocks/active?limit=5&exchange=NSE` — Most active by volume
- `GET /api/stocks/compare?symbols=RELIANCE.NS,TCS.NS&range=3M` — Normalized comparison data
- `GET /api/stocks/:symbol` — Detailed quote & fundamentals
- `GET /api/stocks/:symbol/history?range=1D|1W|1M|3M|6M|1Y|5Y` — Historical OHLCV candles

### Watchlists (Authenticated)
- `GET /api/watchlist` — List user watchlists with enriched quotes
- `POST /api/watchlist` — Create watchlist `{ action: "create_list", name }` or add stock `{ symbol, watchlistId }`
- `DELETE /api/watchlist/:id` — Delete watchlist or remove item (`?symbol=RELIANCE.NS`)

### Price Alerts (Authenticated)
- `GET /api/alerts` — List active and triggered alerts
- `POST /api/alerts` — Create alert `{ symbol, alertType, targetValue }` (`PRICE_ABOVE | PRICE_BELOW | PCT_UP | PCT_DOWN`)
- `PATCH /api/alerts/:id` — Acknowledge or toggle active state
- `DELETE /api/alerts/:id` — Remove alert

### News
- `GET /api/news?category=all|markets|nse-bse|corporate|economy` — Indian financial news headlines

### WebSocket (`/ws`)
- Connect to `ws://localhost:5000/ws?token=<jwt>`
- Receives `MARKET_TICK` (`indices`, `quotes`, `timestamp`) and `ALERT_TRIGGERED` (`alert`).

---

## MongoDB Schema Overview

- **`users`**: `name`, `email` (unique), `passwordHash`, `preferences: { theme, defaultExchange }`, timestamps.
- **`watchlists`**: `userId` (ObjectId ref `User`), `name`, `items: [{ symbol, exchange, companyName, addedAt }]`, timestamps.
- **`alerts`**: `userId` (ObjectId ref `User`), `symbol`, `exchange`, `companyName`, `alertType`, `targetValue`, `baselinePrice`, `isActive`, `triggered`, `triggeredAt`, `triggeredPrice`, `acknowledged`, timestamps.
- **`pricehistories`**: `symbol`, `exchange`, `range`, `dataMode`, `source`, `candles: [{ time, open, high, low, close, volume }]`, `fetchedAt`.
#   s t o c k - p u l s e  
 