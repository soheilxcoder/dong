import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App } from './app/App';
import './index.css';

// Native app: never keep a service worker — a stale one would serve an old shell (false "offline").
// The inline head script handles the common case; this covers any timing gap, every start.
if (Capacitor.isNativePlatform()) {
  try {
    Object.defineProperty(navigator.serviceWorker, 'register', { value: () => new Promise(() => {}), configurable: true });
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
    caches.keys().then((ks) => ks.forEach((k) => caches.delete(k))).catch(() => {});
  } catch { /* very old webviews */ }
}


ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </React.StrictMode>,
);
