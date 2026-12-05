import React from 'react';
import { Layout } from './components/Layout.tsx';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CataloguePage } from './pages/CataloguePage.tsx';
import { ConfirmationPage } from './pages/ConfirmationPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HistoryPage } from './pages/HistoryPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { PaymentPage } from './pages/PaymentPage.tsx';
import { ProposalDocsPage } from './pages/ProposalDocsPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { SupportPage } from './pages/SupportPage.tsx';
import { VerifyIdentityPage } from './pages/VerifyIdentityPage.tsx';
import { VerifyReceiptPage } from './pages/VerifyReceiptPage.tsx';

const PageRouter: React.FC = () => {
  const { route } = useApp();

  switch (route) {
    case 'home':
      return <HomePage />;
    case 'register':
      return <RegisterPage />;
    case 'login':
      return <LoginPage />;
    case 'verify-identity':
      return <VerifyIdentityPage />;
    case 'dashboard':
      return <DashboardPage />;
    case 'catalogue':
      return <CataloguePage />;
    case 'cart':
      return <CartPage />;
    case 'payment':
      return <PaymentPage />;
    case 'confirmation':
      return <ConfirmationPage />;
    case 'verify-receipt':
      return <VerifyReceiptPage />;
    case 'history':
      return <HistoryPage />;
    case 'support':
      return <SupportPage />;
    case 'proposal-docs':
      return <ProposalDocsPage />;
    case 'admin':
      return <AdminPage />;
    default:
      return <HomePage />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <Layout>
        <PageRouter />
      </Layout>
    </AppProvider>
  );
}
