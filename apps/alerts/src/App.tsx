import React from 'react';
import { ShieldAlert, AlertTriangle, Info, Bell, Filter, Download } from 'lucide-react';
import { cn } from '@aff/shared';

const ALERTS = [
  {
    id: 'ALT-1092',
    severity: 'Critical',
    service: 'Ledger-Sync',
    message: 'Continuous downstream failure communicating with Mainframe batch queue.',
    hint: 'Check VPN tunnel to Mainframe Node C. Circuit breaker triggered open.',
    timestamp: 'Today 14:15:22 UTC',
    action: 'Restart Tunnel'
  },
  {
    id: 'ALT-1090',
    severity: 'Warning',
    service: 'Payment-Engine',
    message: 'P95 Latency degraded by 400ms exceeding SLA thresholds.',
    hint: 'High load detected on node pool #3. Automated horizontal scaling in progress.',
    timestamp: 'Today 14:02:11 UTC',
    action: 'View Metrics'
  },
  {
    id: 'ALT-1085',
    severity: 'Info',
    service: 'Auth-Service',
    message: 'JWT signing keys rotated successfully.',
    hint: 'No action required. Keys distributed to edge cache.',
    timestamp: 'Yesterday 23:59:00 UTC',
    action: 'View Log'
  }
];

export default function App() {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <header className="flex justify-between items-end gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
            <Bell className="w-8 h-8 text-secondary" />
            Alert Center
          </h1>
          <p className="text-outline text-sm mt-1">Real-time system events, anomalies, and operational hints.</p>
        </div>
        <div className="flex gap-3">
          <button className="p-2 hover:bg-surface-container-high rounded-xl transition-colors border border-outline-variant/30 text-outline">
            <Filter className="w-5 h-5" />
          </button>
          <button className="p-2 hover:bg-surface-container-high rounded-xl transition-colors border border-outline-variant/30 text-outline">
            <Download className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Alerts Feed */}
      <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm border border-outline-variant/10">
        <div className="divide-y divide-outline-variant/10">
          {ALERTS.map(alert => (
            <div key={alert.id} className="p-6 hover:bg-surface-container-low transition-colors group">
              <div className="flex items-start gap-4">
                <div className={cn(
                  "mt-1 w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                  alert.severity === 'Critical' ? "bg-error/10" :
                  alert.severity === 'Warning' ? "bg-[rgb(186,138,0)]/10" : "bg-secondary/10"
                )}>
                  {alert.severity === 'Critical' && <ShieldAlert className="w-5 h-5 text-error" />}
                  {alert.severity === 'Warning' && <AlertTriangle className="w-5 h-5 text-[rgb(186,138,0)]" />}
                  {alert.severity === 'Info' && <Info className="w-5 h-5 text-secondary" />}
                </div>
                
                <div className="flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "text-[10px] font-bold uppercase px-2 py-0.5 rounded",
                        alert.severity === 'Critical' ? "bg-error text-white" :
                        alert.severity === 'Warning' ? "bg-[rgb(186,138,0)] text-white" : "bg-secondary text-white"
                      )}>{alert.severity}</span>
                      <span className="text-[10px] font-mono text-outline">{alert.timestamp}</span>
                    </div>
                    <span className="text-[10px] font-bold text-outline">#{alert.id}</span>
                  </div>
                  
                  <h3 className="text-lg font-bold text-primary mb-1">{alert.message}</h3>
                  <div className="flex items-center gap-2 text-sm text-outline mb-4">
                    <span className="font-bold text-secondary">Service: {alert.service}</span>
                  </div>

                  <div className="bg-surface-container-low border border-outline-variant/20 rounded-lg p-4">
                    <div className="text-[10px] uppercase font-bold text-primary mb-1 tracking-wider">Root Cause Hint</div>
                    <p className="text-sm text-on-surface-variant font-mono">{alert.hint}</p>
                  </div>
                </div>

                <div className="pl-4 border-l border-outline-variant/20 h-full flex flex-col justify-center shrink-0 min-w-32">
                  <button className="w-full bg-surface-container-high hover:bg-surface-variant text-primary border border-outline-variant/30 text-xs font-bold py-2 px-4 rounded-lg transition-colors">
                    {alert.action}
                  </button>
                  <button className="w-full mt-2 text-xs font-bold text-outline hover:text-primary transition-colors">
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
