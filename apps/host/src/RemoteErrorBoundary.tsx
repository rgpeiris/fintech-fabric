import * as React from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

const IS_DEV = import.meta.env.DEV;

interface Props {
  children: ReactNode;
  fallbackName: string;
}

interface State {
  hasError: boolean;
  errorMsg: string;
}

export class RemoteErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, errorMsg: '' };

  private makeTraceId() {
    if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(6);
      globalThis.crypto.getRandomValues(bytes);
      return `TRACE-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
    }
    return `TRACE-${Date.now().toString(36).toUpperCase()}`;
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMsg: IS_DEV ? error.message : 'A remote module failed. Use the trace ID for investigation.' };
  }

  private logTelemetry(error: Error, info: ErrorInfo) {
    const traceId = this.makeTraceId();
    const payload = {
      traceId,
      mfe: this.props.fallbackName,
      error: IS_DEV ? error.message : 'REDACTED',
      timestamp: new Date().toISOString(),
      componentStack: IS_DEV ? info.componentStack : undefined,
    };
    if (IS_DEV) {
      console.warn('[AFF TELEMETRY] MFE Failure:', payload);
    } else {
      console.warn('[AFF TELEMETRY] MFE Failure traceId:', traceId);
    }
    // Production: fetch('/api/telemetry/mfe-failure', { method: 'POST', body: JSON.stringify(payload) });
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.logTelemetry(error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center p-8 bg-surface-container-lowest">
          <div className="max-w-md bg-white p-6 rounded-2xl border-2 border-error shadow-lg flex items-start gap-4">
            <AlertTriangle className="w-8 h-8 shrink-0 text-error mt-0.5" />
            <div className="flex-1">
              <h3 className="text-lg font-bold text-primary">Remote Module Failed</h3>
              <p className="text-sm mt-1 mb-4 text-outline">
                The <span className="font-mono font-bold">{this.props.fallbackName}</span> remote
                encountered a fatal error or network disconnect.
              </p>
              <div className="bg-surface-container-low p-3 rounded-lg text-[10px] font-mono
                              text-on-surface-variant break-all line-clamp-3 mb-4
                              border border-outline-variant/30">
                {this.state.errorMsg}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { this.setState({ hasError: false, errorMsg: '' }); window.location.reload(); }}
                  className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg
                             hover:opacity-90 transition-all shadow-sm"
                >
                  Hard Reload Shell
                </button>
                <button
                  onClick={() => this.setState({ hasError: false, errorMsg: '' })}
                  className="px-4 py-2 bg-surface-container-high text-primary text-xs font-bold
                             rounded-lg hover:bg-surface-container-highest transition-all
                             border border-outline-variant/30"
                >
                  Try Re-render
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
