import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { HamperDraftProvider } from './context/HamperDraftContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProductCataloguePage from './pages/ProductCataloguePage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import AiAssistantPage from './pages/AiAssistantPage';
import HamperBuilderPage from './pages/HamperBuilderPage';
import QuotationCreatePage from './pages/QuotationCreatePage';
import QuotationDetailPage from './pages/QuotationDetailPage';
import CheckoutPage from './pages/CheckoutPage';
import CustomerDashboardPage from './pages/CustomerDashboardPage';
import OrderTrackingPage from './pages/OrderTrackingPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <HamperDraftProvider>
            <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#143D2B]">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/products" element={<ProductCataloguePage />} />
                  <Route path="/products/:id" element={<ProductDetailsPage />} />
                  <Route path="/ai-assistant" element={<AiAssistantPage />} />
                  <Route path="/builder" element={<HamperBuilderPage />} />
                  <Route
                    path="/quotations/new"
                    element={
                      <ProtectedRoute>
                        <QuotationCreatePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/quotations/:id"
                    element={
                      <ProtectedRoute>
                        <QuotationDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/checkout/:quotationId"
                    element={
                      <ProtectedRoute>
                        <CheckoutPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <CustomerDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/orders/:id"
                    element={
                      <ProtectedRoute>
                        <OrderTrackingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute requireAdmin>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </HamperDraftProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
