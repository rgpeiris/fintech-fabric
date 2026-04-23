import React from 'react';
import { 
  TrendingUp, 
  CheckCircle2, 
  Timer, 
  Database, 
  Activity, 
  Filter, 
  Download,
  AlertTriangle,
  Zap
} from 'lucide-react';
import { SERVICES, TRANSACTIONS } from '@aff/shared';
import { cn } from '@aff/shared';

export default function App() {
  const kpis = [
    { label: 'Total TPS', value: '4,250', change: '+12% vs last hour', icon: Zap, borderClass: 'border-secondary', textClass: 'text-secondary' },
    { label: 'Success Rate', value: '99.94%', change: 'Global benchmark parity', icon: CheckCircle2, borderClass: 'border-success', textClass: 'text-success' },
    { label: 'Error Rate', value: '0.06%', change: '-0.02% deviation', icon: AlertTriangle, borderClass: 'border-error', textClass: 'text-error' },
    { label: 'Avg Latency', value: '112ms', change: '+4ms deviation', icon: Timer, borderClass: 'border-primary', textClass: 'text-primary' },
    { label: 'Active Services', value: '42 / 45', change: '3 services in maintenance', icon: Database, borderClass: 'border-outline', textClass: 'text-outline' },
  ];

  return (
    <div className="max-w-[1600px] mx-auto space-y-8">
      {/* Header & KPI Ribbon */}
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Axonect Fintech Analytics</h1>
          <p className="text-outline text-sm mt-1">Real-time surveillance of cross-border banking integration streams.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[10px] uppercase font-bold text-outline">Last Updated</div>
            <div className="text-xs font-mono tabular-nums">2023-11-24 14:22:01 UTC</div>
          </div>
          <button className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 hover:bg-primary-container transition-colors shadow-sm">
            <Activity className="w-4 h-4" />
            Live Sync
          </button>
        </div>
      </header>

      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))] gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className={cn(
            "bg-surface-container-lowest p-5 rounded-xl border-l-4 shadow-sm",
            kpi.borderClass
          )}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase text-outline tracking-wider">{kpi.label}</span>
              <kpi.icon className={cn("w-5 h-5 opacity-50", kpi.textClass)} />
            </div>
            <div className="text-3xl font-black text-primary tracking-tight tabular-nums">{kpi.value}</div>
            <div className={cn(
              "flex items-center gap-1 text-xs mt-2 font-semibold",
              kpi.label === 'Avg Latency' ? 'text-error' : 'text-on-tertiary-container'
            )}>
              <TrendingUp className="w-3.5 h-3.5" />
              {kpi.change}
            </div>
          </div>
        ))}
      </div>

      {/* Dashboard Grid */}
      <div className="grid [grid-template-columns:repeat(auto-fit,minmax(420px,1fr))] gap-8">
        {/* SECTION 1: MICROSERVICE HEALTH */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-lg font-bold text-primary flex items-center gap-2">
              <Activity className="w-5 h-5 text-accent" />
              Microservice Health
            </h2>
            <div className="flex gap-2">
              <button className="p-1.5 hover:bg-surface-container-high rounded transition-colors border border-outline-variant/30">
                <Filter className="w-4 h-4 text-outline" />
              </button>
              <button className="p-1.5 hover:bg-surface-container-high rounded transition-colors border border-outline-variant/30">
                <Download className="w-4 h-4 text-outline" />
              </button>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm border border-outline-variant/10">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low/50">
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline">Service Name</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline">Domain</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline">Status</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-right">TPS</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-right">Latency</th>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-center">Circuit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  {SERVICES.map((service) => (
                    <tr key={service.id} className="hover:bg-surface-container-low transition-colors group">
                      <td className="px-6 py-4 font-semibold text-primary">{service.name}</td>
                      <td className="px-6 py-4 text-sm text-outline">{service.domain}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase",
                          service.status === 'healthy' ? "bg-tertiary-fixed-dim/20 text-on-tertiary-container" :
                          service.status === 'latency-risk' ? "bg-error-container/30 text-error" :
                          "bg-error/10 text-error"
                        )}>
                          <span className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            service.status === 'healthy' ? "bg-tertiary-fixed-dim animate-pulse" : "bg-error"
                          )}></span>
                          {service.status.replace('-', ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right tabular-nums font-mono text-sm">{service.tps.toLocaleString()}</td>
                      <td className={cn(
                        "px-6 py-4 text-right tabular-nums font-mono text-sm",
                        service.status !== 'healthy' && "text-error font-bold"
                      )}>{service.latency}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={cn(
                          "px-2 py-0.5 rounded border text-[10px] font-bold",
                          service.circuit === 'closed' ? "border-outline-variant/40 text-outline" :
                          service.circuit === 'half-open' ? "border-secondary text-secondary" :
                          "bg-error text-white border-error"
                        )}>
                          {service.circuit.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Secondary Micro-metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/10">
              <div className="text-[10px] font-bold text-outline uppercase mb-2">DB Connections</div>
              <div className="flex items-end gap-2">
                <span className="text-xl font-bold text-primary">884</span>
                <span className="text-xs text-outline mb-0.5">/ 1024</span>
              </div>
            </div>
            <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/10">
              <div className="text-[10px] font-bold text-outline uppercase mb-2">Heap Usage</div>
              <div className="flex items-end gap-2">
                <span className="text-xl font-bold text-primary">62<span className="text-sm font-normal">%</span></span>
                <span className="text-xs text-on-tertiary-container mb-0.5 font-bold">Stable</span>
              </div>
            </div>
            <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/10">
              <div className="text-[10px] font-bold text-outline uppercase mb-2">Inflight Req</div>
              <div className="flex items-end gap-2">
                <span className="text-xl font-bold text-primary">2,110</span>
                <span className="text-xs text-secondary mb-0.5 font-bold">Active</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: REAL-TIME TRANSACTION FEED */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-lg font-bold text-primary flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent" />
              Transaction Feed
            </h2>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-accent animate-pulse"></span>
              <span className="text-[10px] font-bold text-outline uppercase">Live</span>
            </div>
          </div>

          <div className="bg-primary-container text-white p-6 rounded-2xl relative overflow-hidden mb-4">
            <div className="relative z-10">
              <div className="text-[10px] font-bold opacity-60 uppercase mb-4 tracking-widest">Axonect Fabric Node 04</div>
              <div className="text-2xl font-black mb-1">US-EAST-01</div>
              <div className="text-sm opacity-80 mb-6">Master Control Plane</div>
              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {['AF', 'JD', 'MK'].map((initials) => (
                    <div key={initials} className="w-8 h-8 rounded-full border-2 border-primary-container bg-surface-variant flex items-center justify-center text-[10px] font-bold text-primary">
                      {initials}
                    </div>
                  ))}
                </div>
                <div className="text-xs font-medium">+4 active watchers</div>
              </div>
            </div>
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-3xl"></div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/10 overflow-hidden flex flex-col h-[600px]">
            <div className="p-4 border-b border-outline-variant/10 bg-surface-container-low/30">
              <div className="grid grid-cols-12 text-[10px] font-bold uppercase text-outline tracking-wider">
                <div className="col-span-4">Correlation ID</div>
                <div className="col-span-3 text-center">Status</div>
                <div className="col-span-5 text-right">Endpoint</div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-outline-variant/5">
              {TRANSACTIONS.map((txn) => (
                <div key={txn.id} className="p-4 hover:bg-surface-container-low/40 transition-colors">
                  <div className="grid grid-cols-12 items-center gap-2">
                    <div className="col-span-4">
                      <div className="text-xs font-mono font-semibold text-primary truncate">{txn.id}</div>
                      <div className="text-[10px] text-outline">{txn.timestamp}</div>
                    </div>
                    <div className="col-span-3 text-center">
                      <span className={cn(
                        "text-[10px] font-bold",
                        txn.status === 'fail'
                          ? "text-error"
                          : txn.status === '404'
                            ? "text-[rgb(186,138,0)]"
                            : "text-on-tertiary-container"
                      )}>{txn.status === 'fail' ? "503 ERR" : txn.status === '404' ? "404" : "200 OK"}</span>
                    </div>
                    <div className="col-span-5 text-right">
                      <div className="text-[10px] font-bold text-primary truncate">{txn.endpoint}</div>
                      <div className="text-[9px] text-outline font-mono">{txn.latency}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 bg-surface-container-low/50 text-center border-t border-outline-variant/10">
              <button className="text-[10px] font-bold text-secondary uppercase hover:underline tracking-widest">Expand Audit Log</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
