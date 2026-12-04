import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { MarketStreamProvider } from './context/MarketStreamContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ExchangeMarketPage } from './pages/ExchangeMarketPage';
import { StockDetailPage } from './pages/StockDetailPage';
import { WatchlistPage } from './pages/WatchlistPage';
import { ComparePage } from './pages/ComparePage';
import { AlertsPage } from './pages/AlertsPage';
import { NewsPage } from './pages/NewsPage';
import { LoginPage, ProfilePage, RegisterPage } from './pages/AuthPages';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MarketStreamProvider>
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/nse" element={<ExchangeMarketPage exchange="NSE" />} />
                <Route path="/bse" element={<ExchangeMarketPage exchange="BSE" />} />
                <Route path="/stock/:symbol" element={<StockDetailPage />} />
                <Route path="/watchlist" element={<WatchlistPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/alerts" element={<AlertsPage />} />
                <Route path="/news" element={<NewsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </MarketStreamProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
