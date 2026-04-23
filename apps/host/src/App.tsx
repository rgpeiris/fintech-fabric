import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './Layout';
import { RemoteErrorBoundary } from './RemoteErrorBoundary';

// ─── Build-time injected constants from vite.config.ts via remotes.json ──────
// These are replaced at bundle time — source code never contains URLs directly.
declare const __AFF_ALLOWED_ORIGINS__: string[];
declare const __AFF_REMOTE_ORIGINS__: Record<string, string>;

// Module Federation Imports (resolved at runtime from federation remoteEntry.js)
const DashboardView = React.lazy(() => import('dashboard/App'));
const HealthView = React.lazy(() => import('health/App'));
const TraceView = React.lazy(() => import('trace/App'));
const ApiCatalog = React.lazy(() => import('catalog/App'));
const AlertCenter = React.lazy(() => import('alerts/App'));

const SafeRemote = ({ moduleName, remoteKey, Component }: {
  moduleName: string;
  /**
   * Key from remotes.json (e.g. "dashboard"). Used to look up the build-time
   * injected origin from __AFF_REMOTE_ORIGINS__, which is derived from the
   * same manifest entry that configured the federation URL.
   *
   * ATTESTATION CAVEAT: This validates that the *declared* remote origin
   * matches the manifest allowlist. It does not cryptographically attest the
   * response payload at runtime. True fetch-level attestation requires CSP
   * `connect-src` headers or a service worker interceptor — both should be
   * configured at the reverse-proxy / CDN layer for banking production.
   */
  remoteKey: string;
  Component: React.ElementType;
}) => {
  // Derive origin from build-time injected map — same source as vite federation config.
  const origin = __AFF_REMOTE_ORIGINS__[remoteKey];

  if (!origin || !__AFF_ALLOWED_ORIGINS__.includes(origin)) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8">
        <div className="max-w-md bg-white border-2 border-error rounded-2xl p-6 shadow-lg">
          <p className="font-bold text-error text-sm uppercase tracking-wide mb-1">Security Block</p>
          <p className="text-primary text-sm">
            Remote <span className="font-mono font-bold">{remoteKey}</span> origin{' '}
            <span className="font-mono">{origin ?? '(undefined)'}</span> is not in the build-time allowlist.
          </p>
        </div>
      </div>
    );
  }

  return (
    <RemoteErrorBoundary fallbackName={moduleName}>
      <Suspense fallback={
          <div className="flex h-full w-full items-center justify-center bg-surface-container-lowest">
              <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                  <div className="text-sm font-bold text-outline uppercase tracking-widest animate-pulse">
                    Routing to {moduleName} Remote...
                  </div>
              </div>
          </div>
        }>
        <Component />
      </Suspense>
    </RemoteErrorBoundary>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<SafeRemote moduleName="Analytics Dashboard" remoteKey="dashboard" Component={DashboardView} />} />
          <Route path="/health"    element={<SafeRemote moduleName="Microservice Health"  remoteKey="health"    Component={HealthView}    />} />
          <Route path="/trace"     element={<SafeRemote moduleName="Distributed Tracing"  remoteKey="trace"     Component={TraceView}     />} />
          <Route path="/catalog"   element={<SafeRemote moduleName="API Catalog"          remoteKey="catalog"   Component={ApiCatalog}    />} />
          <Route path="/alerts"    element={<SafeRemote moduleName="Alert Center"         remoteKey="alerts"    Component={AlertCenter}   />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
