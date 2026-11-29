import { Component, StrictMode, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { startSiteTracking } from './lib/site-tracking';
import { SHOP, whatsappUrl } from './lib/policy';
import './index.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/** Inline styles on purpose: this screen must work even if the stylesheet failed to load. */
const recoveryStyles = {
  page: {
    minHeight: '100vh',
    padding: '40px 20px',
    backgroundColor: '#111315',
    color: '#f5f3ee',
    fontFamily: 'system-ui, sans-serif',
  },
  body: { marginTop: '12px', maxWidth: '36rem', color: '#b8b4aa', lineHeight: 1.6 },
  actions: { marginTop: '24px', display: 'flex', flexWrap: 'wrap', gap: '12px' },
  button: {
    padding: '10px 20px',
    border: 'none',
    borderRadius: '8px',
    backgroundColor: '#f5f3ee',
    color: '#111315',
    fontWeight: 600,
    cursor: 'pointer',
  },
  link: {
    padding: '10px 20px',
    border: '1px solid #f5f3ee',
    borderRadius: '8px',
    color: '#f5f3ee',
    fontWeight: 600,
    textDecoration: 'none',
  },
} as const;

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('The app crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={recoveryStyles.page}>
        <h1 style={{ fontSize: '24px', fontWeight: 700 }}>Something went wrong</h1>
        <p style={recoveryStyles.body}>
          The page could not load properly. Reloading usually fixes it. If it keeps happening,
          message {SHOP.name} on WhatsApp and we will help you directly.
        </p>
        <div style={recoveryStyles.actions}>
          <button
            type="button"
            style={recoveryStyles.button}
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
          <a
            href={whatsappUrl()}
            target="_blank"
            rel="noopener noreferrer"
            style={recoveryStyles.link}
          >
            Message us on WhatsApp
          </a>
        </div>
      </div>
    );
  }
}

startSiteTracking();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error: unknown) => {
      console.warn('Service worker registration failed:', error);
    });
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root was not found in index.html');

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);