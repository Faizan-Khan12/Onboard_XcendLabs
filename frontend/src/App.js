import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import AppLayout from "@/components/AppLayout";
import LoginPage from "@/pages/LoginPage";
import DashboardPage from "@/pages/DashboardPage";
import ClientsPage from "@/pages/ClientsPage";
import NewClientPage from "@/pages/NewClientPage";
import ClientDetailPage from "@/pages/ClientDetailPage";
import ContractSignPage from "@/pages/ContractSignPage";
import PaymentResultPage from "@/pages/PaymentResultPage";
import AdminPage from "@/pages/AdminPage";
import ClientPortalPage from "@/pages/ClientPortalPage";
import TemplatesPage from "@/pages/TemplatesPage";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center"><div className="text-zinc-400 text-sm">Loading...</div></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/sign/:token" element={<ContractSignPage />} />
          <Route path="/portal/:clientId/:token" element={<ClientPortalPage />} />
          <Route path="/payment/success" element={<PaymentResultPage type="success" />} />
          <Route path="/payment/cancel" element={<PaymentResultPage type="cancel" />} />
          <Route path="/*" element={
            <ProtectedRoute>
              <AppLayout>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/clients" element={<ClientsPage />} />
                  <Route path="/clients/new" element={<NewClientPage />} />
                  <Route path="/clients/:id" element={<ClientDetailPage />} />
                  <Route path="/templates" element={<TemplatesPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                </Routes>
              </AppLayout>
            </ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
