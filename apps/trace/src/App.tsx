import React, { useState } from 'react';
import {
  Search,
  RefreshCw,
  Share2,
  Smartphone,
  Network,
  Cpu,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import { TRANSACTIONS } from '@aff/shared';
import { cn } from '@aff/shared';
import type { Transaction } from '@aff/shared';

const TRACE_SCENARIOS: Record<
  string,
  {
    channel: string;
    internalService: string;
    downstreamLabel: string;
    host: string;
    region: string;
  }
> = {
  '/v1/refund': {
    channel: 'Mobile App',
    internalService: 'Payment-Engine',
    downstreamLabel: 'Visa-API (External)',
    host: 'api.visa.com',
    region: 'us-east-1',
  },
  '/v1/account': {
    channel: 'Retail Web',
    internalService: 'Auth-Service',
    downstreamLabel: 'Account-Ledger',
    host: 'accounts.aff.internal',
    region: 'eu-west-1',
  },
  '/v1/transfer': {
    channel: 'Branch Portal',
    internalService: 'Ledger-Sync',
    downstreamLabel: 'Settlement-Switch',
    host: 'settlement.aff.internal',
    region: 'ap-south-1',
  },
  '/v1/limit': {
    channel: 'Ops Console',
    internalService: 'Risk-Policy',
    downstreamLabel: 'Policy-Store',
    host: 'risk.aff.internal',
    region: 'us-central-1',
  },
};

export default function App() {
  const [selectedTxn, setSelectedTxn] = useState<Transaction>(TRANSACTIONS[0]);
  const scenario = TRACE_SCENARIOS[selectedTxn.endpoint] ?? {
    channel: 'Internal Client',
    internalService: 'Gateway-Service',
    downstreamLabel: 'Downstream-API',
    host: 'api.internal.aff.local',
    region: 'us-east-1',
  };
  const isFailedTxn = selectedTxn.status === 'fail';
  const downstreamTextClass = isFailedTxn ? 'text-on-error-container' : 'text-primary';
  const downstreamMetaClass = isFailedTxn ? 'text-error' : 'text-success';
  const downstreamCardClass = isFailedTxn
    ? 'bg-error-container border-2 border-error'
    : 'bg-success/10 border-2 border-success';
  const downstreamDotClass = isFailedTxn
    ? 'bg-error ring-4 ring-error/20'
    : 'bg-success ring-4 ring-success/20';
  const bannerClass = isFailedTxn ? 'bg-error text-on-error' : 'bg-success/15 text-primary';
  const bannerTitle = isFailedTxn ? 'CRITICAL: Downstream Failure' : 'Trace Completed Successfully';
  const bannerBody = isFailedTxn
    ? `${scenario.downstreamLabel} exceeded the ${selectedTxn.latency} response window${
        selectedTxn.retryCount > 0 ? ` after ${selectedTxn.retryCount} retries` : ''
      }. Circuit breaker state is elevated for this route.`
    : `${scenario.downstreamLabel} completed ${selectedTxn.method} ${selectedTxn.endpoint} in ${selectedTxn.latency}. No retries were required and the trace closed cleanly.`;
  const getTxnStatusLabel = (txn: Transaction) => (txn.status === 'fail' ? 'FAIL' : txn.status === '404' ? '404' : 'SUCCESS');
  const getTxnStatusClass = (txn: Transaction) => (
    txn.status === 'fail'
      ? 'bg-error-container text-on-error-container'
      : txn.status === '404'
        ? 'bg-[rgb(186,138,0)]/20 text-[rgb(186,138,0)]'
        : 'bg-success/20 text-success'
  );

  return (
    <div className="max-w-[1600px] mx-auto w-full flex flex-col min-h-[600px] overflow-x-hidden">
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden">
        <section className="w-full lg:w-80 h-full border-r border-outline-variant/20 bg-surface-container-low flex flex-col">
          <div className="p-4 border-b border-outline-variant/20">
            <h2 className="text-[10px] font-bold text-outline tracking-widest uppercase mb-4">Recent Transactions</h2>
            <div className="relative">
              <Search className="absolute left-3 top-2 w-4 h-4 text-outline" />
              <input
                type="text"
                placeholder="Correlation ID..."
                className="w-full pl-9 pr-4 py-1.5 text-xs bg-surface-container-lowest border-none rounded-lg focus:ring-1 focus:ring-secondary/30 placeholder:text-outline/50"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {TRANSACTIONS.map((txn) => (
              <div
                key={txn.id}
                onClick={() => setSelectedTxn(txn)}
                className={cn(
                  'p-4 border-l-4 transition-colors cursor-pointer',
                  selectedTxn.id === txn.id
                    ? 'bg-white border-primary shadow-sm'
                    : txn.status === 'fail'
                      ? 'bg-surface-container-lowest border-error opacity-70'
                      : 'hover:bg-white border-transparent opacity-70 hover:opacity-100',
                )}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className="text-[11px] font-mono font-bold text-primary">{txn.id}</span>
                  <span className={cn('text-[10px] px-1.5 py-0.5 rounded font-bold uppercase', getTxnStatusClass(txn))}>
                    {getTxnStatusLabel(txn)}
                  </span>
                </div>
                <div className="text-[10px] text-on-surface-variant flex items-center justify-between">
                  <span>{txn.method} {txn.endpoint}</span>
                  <span>{txn.timestamp}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="flex-1 flex flex-col overflow-hidden bg-surface-container-lowest">
          <div className="flex-1 p-8 overflow-y-auto">
            <div className="flex justify-between items-center mb-12">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-primary flex items-center gap-2">
                  Transaction Trace
                  <span className="text-sm font-normal text-outline">{selectedTxn.id}</span>
                </h2>
                <p className="text-sm text-on-surface-variant mt-1">
                  {scenario.channel} initiated {selectedTxn.method} {selectedTxn.endpoint} at {selectedTxn.timestamp}.
                </p>
              </div>
              <div className="flex gap-3">
                <button className="flex items-center gap-2 px-4 py-2 bg-surface-container-high rounded-full text-xs font-bold text-primary border border-outline-variant/30 hover:bg-surface-container-highest transition-all">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Re-run Trace
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-full text-xs font-bold shadow-md hover:opacity-90 transition-all">
                  <Share2 className="w-3.5 h-3.5" />
                  Export Log
                </button>
              </div>
            </div>

            <div className="relative space-y-6">
              <div className="absolute inset-0 trace-line opacity-20 pointer-events-none"></div>

              <div className="relative flex items-center gap-4">
                <div className="w-32 text-right text-[10px] font-bold text-outline tracking-wider uppercase">Channel</div>
                <div className="flex-1 flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full bg-secondary ring-4 ring-secondary/10 z-10"></div>
                  <div className="h-10 px-4 bg-surface-container-high border border-outline-variant/40 rounded-lg flex items-center justify-between w-[170px] shadow-sm">
                    <span className="text-xs font-bold">{scenario.channel}</span>
                    <Smartphone className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="text-[10px] font-mono text-outline">+0ms</div>
                </div>
              </div>

              <div className="relative flex items-center gap-4">
                <div className="w-32 text-right text-[10px] font-bold text-outline tracking-wider uppercase">Edge</div>
                <div className="flex-1 flex items-center gap-3 ml-12">
                  <div className="w-4 h-4 rounded-full bg-secondary ring-4 ring-secondary/10 z-10"></div>
                  <div className="h-10 px-4 bg-surface-container-high border border-outline-variant/40 rounded-lg flex items-center justify-between w-[200px] shadow-sm">
                    <span className="text-xs font-bold">API Gateway</span>
                    <Network className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="text-[10px] font-mono text-secondary font-bold">+12ms</div>
                </div>
              </div>

              <div className="relative flex items-center gap-4">
                <div className="w-32 text-right text-[10px] font-bold text-outline tracking-wider uppercase">Internal</div>
                <div className="flex-1 flex items-center gap-3 ml-24">
                  <div className="w-4 h-4 rounded-full bg-secondary ring-4 ring-secondary/10 z-10"></div>
                  <div className="h-10 px-4 bg-surface-container-high border border-outline-variant/40 rounded-lg flex items-center justify-between w-[220px] shadow-sm">
                    <span className="text-xs font-bold">{scenario.internalService}</span>
                    <Cpu className="w-4 h-4 text-secondary" />
                  </div>
                  <div className="text-[10px] font-mono text-secondary font-bold">+2ms</div>
                </div>
              </div>

              <div className="relative flex items-center gap-4">
                <div className="w-32 text-right text-[10px] font-bold text-outline tracking-wider uppercase">Service</div>
                <div className="flex-1 flex items-center gap-3 ml-36">
                  <div className="w-4 h-4 rounded-full bg-secondary ring-4 ring-secondary/10 z-10"></div>
                  <div className="h-10 px-4 bg-primary text-white rounded-lg flex items-center justify-between w-[240px] shadow-md ring-2 ring-primary/20">
                    <span className="text-xs font-bold truncate max-w-[150px]">{selectedTxn.endpoint}</span>
                    <span className="text-[10px] font-mono opacity-80 uppercase shrink-0">Active Hook</span>
                  </div>
                  <div className="text-[10px] font-mono text-secondary font-bold">+10ms</div>
                </div>
              </div>

              <div className="relative flex items-center gap-4">
                <div
                  className={cn(
                    'w-32 text-right text-[10px] font-bold tracking-wider uppercase',
                    isFailedTxn ? 'text-error' : 'text-success',
                  )}
                >
                  Downstream
                </div>
                <div className="flex-1 flex items-center gap-3 ml-48">
                  <div className={cn('w-4 h-4 rounded-full z-10', downstreamDotClass)}></div>
                  <div className={cn('h-14 px-4 rounded-lg flex flex-col justify-center w-[300px] shadow-lg', downstreamCardClass)}>
                    <div className="flex justify-between items-center">
                      <span className={cn('text-xs font-black uppercase', downstreamTextClass)}>{scenario.downstreamLabel}</span>
                      <AlertTriangle className={cn('w-4 h-4', isFailedTxn ? 'text-error fill-error/20' : 'text-success')} />
                    </div>
                    <div className={cn('text-[10px] font-bold mt-1', downstreamMetaClass)}>
                      {isFailedTxn ? `FAILURE POINT: ${selectedTxn.latency}` : `COMPLETED IN ${selectedTxn.latency}`}
                    </div>
                  </div>
                  {selectedTxn.retryCount > 0 && (
                    <div className="flex flex-col gap-1 ml-4">
                      {Array.from({ length: selectedTxn.retryCount }).map((_, index) => (
                        <div
                          key={`${selectedTxn.id}-retry-${index}`}
                          className={cn(
                            'flex items-center gap-2 px-3 py-1 bg-surface-container-high rounded-full border border-outline-variant/30',
                            index === selectedTxn.retryCount - 1 && isFailedTxn ? '' : 'opacity-60',
                          )}
                        >
                          <span className="text-[10px] font-bold">Retry {index + 1}</span>
                          <span
                            className={cn(
                              'w-1.5 h-1.5 rounded-full',
                              index === selectedTxn.retryCount - 1 && isFailedTxn ? 'bg-error' : 'bg-outline',
                            )}
                          ></span>
                          <span className="text-[9px] font-mono">{selectedTxn.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className={cn('mt-8 ml-0 lg:ml-[200px] max-w-[600px] p-4 rounded-xl shadow-xl flex items-start gap-4', bannerClass)}>
              <ShieldAlert className="w-8 h-8 shrink-0" />
              <div>
                <h3 className="font-bold text-lg leading-none">{bannerTitle}</h3>
                <p className="text-sm opacity-90 mt-1">{bannerBody}</p>
              </div>
            </div>
          </div>

          <div className="h-64 border-t border-outline-variant/30 bg-surface-container-lowest flex flex-col">
            <div className="px-6 py-3 bg-surface-container-low border-b border-outline-variant/20 flex justify-between items-center">
              <div className="flex gap-6">
                <button className="text-xs font-bold text-primary border-b-2 border-primary pb-1">Request Headers</button>
                <button className="text-xs font-medium text-outline hover:text-on-surface transition-colors pb-1">Response Payload</button>
                <button className="text-xs font-medium text-outline hover:text-on-surface transition-colors pb-1">System Logs</button>
              </div>
              <span className="text-[10px] font-mono text-outline uppercase">
                Active Hop: {selectedTxn.endpoint} -&gt; {scenario.downstreamLabel}
              </span>
            </div>
            <div className="flex-1 p-6 font-mono text-[11px] overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-8 text-on-surface-variant">
              <div className="space-y-1.5">
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">Host:</span> <span className="text-primary">{scenario.host}</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">User-Agent:</span> <span>AFF-Network-Engine/2.4 (Internal)</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">X-Correlation-ID:</span> <span className="text-secondary font-bold">{selectedTxn.id}</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">Accept:</span> <span>application/json</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">Authorization:</span> <span>Bearer ************93d8</span></div>
              </div>
              <div className="space-y-1.5">
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">Content-Type:</span> <span>application/json</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">Connection:</span> <span>keep-alive</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">X-AFF-Region:</span> <span>{scenario.region}</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">X-Retry-Count:</span> <span>{selectedTxn.retryCount}</span></div>
                <div className="flex gap-4"><span className="w-32 text-outline shrink-0">Cache-Control:</span> <span>no-cache</span></div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
