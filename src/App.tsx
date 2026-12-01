/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { Suspense, lazy } from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { CustomCursor } from './components/Effects';
import { Layout } from './components/Layout';
import HomePage from './pages/HomePage';

const ShopPage = lazy(() => import('./pages/ShopPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderStatusPage = lazy(() => import('./pages/OrderStatusPage'));
const AccessPage = lazy(() => import('./pages/AccessPage'));
const ProSalesPage = lazy(() => import('./pages/ProSalesPage'));
const ProAppPage = lazy(() => import('./pages/ProAppPage'));
const JournalPage = lazy(() => import('./pages/JournalPage'));
const CalculatorsPage = lazy(() => import('./pages/CalculatorsPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const InfoPages = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.LearningPage })));
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })));
const FaqPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.FaqPage })));
const ContactPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })));
const PolicyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PolicyPage })));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[#84a095]">
      Loading workspace...
    </div>
  );
}

function AppRouter() {
  const { path, navigate } = useStore();

  // Standalone full-screen layouts for /admin and /pro-app
  if (path === '/admin' || path.startsWith('/admin/')) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <AdminPage />
      </Suspense>
    );
  }

  if (path === '/pro-app' || path.startsWith('/pro-app/')) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <ProAppPage />
      </Suspense>
    );
  }

  let pageNode: React.ReactNode = null;

  if (path === '/' || path === '/index.html') {
    pageNode = <HomePage />;
  } else if (path === '/shop') {
    pageNode = <ShopPage />;
  } else if (path.startsWith('/product/')) {
    const id = decodeURIComponent(path.replace('/product/', '').split('/')[0] || '');
    pageNode = <ProductDetailPage productId={id} />;
  } else if (path === '/cart') {
    pageNode = <CartPage />;
  } else if (path === '/checkout') {
    pageNode = <CheckoutPage />;
  } else if (path === '/order') {
    pageNode = <OrderStatusPage />;
  } else if (path === '/access') {
    pageNode = <AccessPage />;
  } else if (path === '/pro') {
    pageNode = <ProSalesPage />;
  } else if (path === '/journal') {
    pageNode = <JournalPage />;
  } else if (path === '/calculators') {
    pageNode = <CalculatorsPage />;
  } else if (path === '/learning') {
    pageNode = <InfoPages />;
  } else if (path === '/about') {
    pageNode = <AboutPage />;
  } else if (path === '/faq') {
    pageNode = <FaqPage />;
  } else if (path === '/contact') {
    pageNode = <ContactPage />;
  } else if (path === '/privacy') {
    pageNode = <PolicyPage kind="privacy" />;
  } else if (path === '/terms') {
    pageNode = <PolicyPage kind="terms" />;
  } else if (path === '/refund') {
    pageNode = <PolicyPage kind="refund" />;
  } else {
    pageNode = (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-4xl font-bold text-[#eef5f0]">404 — Page Not Found</h1>
        <p className="text-sm text-[#8da89d]">The page you requested does not exist.</p>
        <button
          onClick={() => navigate('/')}
          className="nt-btn-mint rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <Layout>
      <Suspense fallback={<RouteFallback />}>{pageNode}</Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <CustomCursor />
      <AppRouter />
    </StoreProvider>
  );
}
