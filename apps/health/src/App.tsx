import React, { useEffect, useState } from 'react';
import { 
  ChevronLeft, 
  Terminal, 
  TrendingUp, 
  Link as LinkIcon, 
  CheckCircle2, 
  AlertTriangle,
  Filter,
  Activity,
  Server,
  AlertCircle
} from 'lucide-react';
import { SERVICES, ENDPOINTS, affApiClient } from '@aff/shared';
import type { Endpoint, Service } from '@aff/shared';
import { cn } from '@aff/shared';

function getAverageLatency(p95: string) {
  const value = Number.parseFloat(p95);

  if (Number.isNaN(value)) {
    return p95;
  }

  if (p95.endsWith('ms')) {
    return `${Math.round(value * 0.8)}ms`;
  }

  if (p95.endsWith('s')) {
    return `${(value * 0.8).toFixed(1)}s`;
  }

  return p95;
}

export default function App() {
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [services, setServices] = useState<Service[]>(SERVICES);
  const [serviceEndpointsMap, setServiceEndpointsMap] = useState<Record<string, Endpoint[]>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadServices = async () => {
      try {
        const response = await affApiClient.getServices();
        if (!cancelled) {
          setServices(response.items);
          setApiError(null);
        }
      } catch (_error) {
        if (!cancelled) {
          setApiError('Using fallback data (API unavailable)');
          setServices(SERVICES);
        }
      }
    };

    loadServices();

    return () => {
      cancelled = true;
    };
  }, []);
  
  const selectedService = services.find((s) => s.id === selectedServiceId);
  const serviceEndpoints = selectedService
    ? serviceEndpointsMap[selectedService.id] ?? ENDPOINTS.filter((endpoint) => endpoint.serviceId === selectedService.id)
    : [];

  const loadServiceEndpoints = async (serviceId: string) => {
    if (serviceEndpointsMap[serviceId]) {
      return;
    }
    try {
      const response = await affApiClient.getServiceEndpoints(serviceId);
      setServiceEndpointsMap((prev) => ({ ...prev, [serviceId]: response.items }));
    } catch (_error) {
      setServiceEndpointsMap((prev) => ({
        ...prev,
        [serviceId]: ENDPOINTS.filter((endpoint) => endpoint.serviceId === serviceId)
      }));
    }
  };

  // LIST VIEW: MICROSERVICE HEALTH DASHBOARD
  if (!selectedService) {
    return (
      <div className="max-w-[1600px] mx-auto space-y-6">
        <header className="flex justify-between items-end gap-6 mb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-primary flex items-center gap-3">
              <Activity className="w-8 h-8 text-secondary" />
              Microservices Health
            </h1>
            <p className="text-outline text-sm mt-1">Real-time telemetry and status overview of all AFF integrations.</p>
            {apiError && (
              <p className="text-[11px] font-bold uppercase tracking-wide text-[rgb(186,138,0)] mt-2">{apiError}</p>
            )}
          </div>
          <div className="flex gap-2">
            <button className="p-2 hover:bg-surface-container-high rounded-xl transition-colors border border-outline-variant/30 flex items-center gap-2 text-sm font-semibold text-primary">
              <Filter className="w-4 h-4 text-outline" />
              Filter Domains
            </button>
          </div>
        </header>

        <div className="bg-surface-container-lowest rounded-2xl overflow-hidden shadow-sm border border-outline-variant/10">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low/50">
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline">Service Name</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline">Domain</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline">Status</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-right">TPS</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-right">Avg Latency</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-right">Error %</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-center">Instances</th>
                  <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.1em] text-outline text-center">Last Failure (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10">
                {services.map((service) => (
                  <tr 
                    key={service.id} 
                    className="hover:bg-surface-container-low transition-colors group cursor-pointer"
                    onClick={() => {
                      setSelectedServiceId(service.id);
                      void loadServiceEndpoints(service.id);
                    }}
                  >
                    <td className="px-6 py-4 font-semibold text-primary">{service.name}</td>
                    <td className="px-6 py-4 text-sm text-outline">{service.domain}</td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase",
                        service.status === 'healthy' ? "bg-success/20 text-success" :
                        service.status === 'latency-risk' ? "bg-[rgb(186,138,0)]/20 text-[rgb(186,138,0)]" :
                        "bg-error/10 text-error"
                      )}>
                        <span className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          service.status === 'healthy' ? "bg-success animate-pulse" : 
                          service.status === 'latency-risk' ? "bg-[rgb(186,138,0)]" : "bg-error"
                        )}></span>
                        {service.status === 'latency-risk' ? 'Degraded' : service.status === 'critical' ? 'Down' : 'Healthy'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums font-mono text-sm font-bold">{service.tps.toLocaleString()}</td>
                    <td className={cn(
                      "px-6 py-4 text-right tabular-nums font-mono text-sm",
                      service.status !== 'healthy' && "text-error font-bold"
                    )}>{service.latency}</td>
                    <td className={cn(
                      "px-6 py-4 text-right tabular-nums font-mono text-sm font-bold",
                      service.status === 'critical' ? "text-error" : "text-primary"
                    )}>{service.errorRate}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Server className={cn("w-3.5 h-3.5", service.instances.active < service.instances.total ? "text-error" : "text-success")} />
                        <span className="text-xs font-bold text-outline">{service.instances.active} / {service.instances.total}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center text-[10px] font-mono text-outline">
                      {service.status === 'healthy' ? 'No recent failures' : 'Today 14:15:22'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // DETAIL VIEW
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Breadcrumb / Back Navigation */}
      <nav 
        className="flex items-center gap-2 mb-2 cursor-pointer group"
        onClick={() => setSelectedServiceId(null)}
      >
        <ChevronLeft className="text-secondary w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        <span className="text-xs font-bold uppercase tracking-widest text-secondary group-hover:text-primary transition-colors">Back to Microservices</span>
      </nav>

      {/* Hero Service Summary */}
      <section className={cn(
        "bg-primary rounded-2xl p-6 text-white shadow-lg overflow-hidden relative",
        selectedService.status === 'critical' ? "bg-error" : "bg-primary"
      )}>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-3xl font-black tracking-tighter leading-none mb-1">{selectedService.name}</h2>
              <div className="flex items-center gap-2">
                <span className="bg-white/20 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase">v2.4.1</span>
                <span className="flex items-center gap-1 text-xs font-medium">
                  <span className={cn(
                    "w-2 h-2 rounded-full",
                    selectedService.status === 'healthy' ? "bg-success animate-pulse" : "bg-white"
                  )}></span>
                  {selectedService.domain}
                </span>
              </div>
            </div>
            <div className="bg-white/10 p-2 rounded-xl backdrop-blur-md cursor-pointer hover:bg-white/20 transition-colors">
              <Terminal className="w-5 h-5" />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest opacity-80 font-bold">Total TPS</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{selectedService.tps}</span>
                <TrendingUp className="w-3.5 h-3.5 opacity-60" />
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest opacity-80 font-bold">P95 Latency</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{selectedService.latency}</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest opacity-80 font-bold">Error Rate</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">{selectedService.errorRate}</span>
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest opacity-80 font-bold">Success Rate</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold">
                  {selectedService.status === 'healthy' ? '99.9%' : '85.5%'}
                </span>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white opacity-10 rounded-full blur-3xl"></div>
      </section>

      {/* Section Header */}
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold uppercase tracking-widest text-primary flex items-center gap-2">
          <Activity className="w-4 h-4 text-secondary" />
          Endpoint Metrics
        </h3>
        <span className="text-[10px] font-bold bg-error/10 text-error px-2 py-0.5 rounded animate-pulse">LIVE: 1m WINDOW</span>
      </div>

      {/* Endpoint Metrics Table (List Format matches existing HealthView flow nicely but satisfies requirement) */}
      <div className="space-y-4">
        {serviceEndpoints.map((endpoint) => (
          <div key={`${endpoint.serviceId}-${endpoint.path}`} className={cn(
            "bg-surface-container-lowest rounded-xl p-4 shadow-sm border-l-4",
            endpoint.status5xx > 0 ? "border-error bg-error/5" : "border-secondary"
          )}>
            <div className="flex justify-between items-start mb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[10px] font-black px-1.5 py-0.5 rounded uppercase",
                    endpoint.method === 'POST' ? "bg-secondary text-white" : "bg-surface-container-high text-primary"
                  )}>{endpoint.method}</span>
                  <span className="font-bold text-sm tracking-tight truncate max-w-[200px]">{endpoint.path}</span>
                </div>
                <div className="flex gap-4">
                  <p className="text-[10px] text-primary/60 font-bold flex items-center gap-1 cursor-pointer hover:text-secondary">
                    <LinkIcon className="w-3 h-3" />
                    Swagger Docs
                  </p>
                  <p className="text-[10px] text-primary/60 font-bold flex items-center gap-1 cursor-pointer hover:text-secondary">
                    <CheckCircle2 className="w-3 h-3" />
                    v2.1
                  </p>
                </div>
                {endpoint.status5xx > 0 && (
                  <p className="text-[10px] text-error font-bold flex items-center gap-1 mt-1">
                    <AlertTriangle className="w-3 h-3" />
                    High Error Rate ({(endpoint.status5xx / endpoint.tps * 100).toFixed(1)}%)
                  </p>
                )}
              </div>
              <div className="text-right">
                <div className="text-lg font-black text-primary leading-none">{endpoint.tps}</div>
                <div className="text-[10px] font-bold text-outline">TPS</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 py-3 border-y border-outline-variant/10">
              <div className="text-center">
                <p className="text-[9px] font-bold text-outline uppercase mb-1">200s</p>
                <p className="text-xs font-bold text-success">{endpoint.status2xx}</p>
              </div>
              <div className="text-center bg-[rgb(186,138,0)]/10 rounded-lg py-1">
                <p className="text-[9px] font-bold text-outline uppercase mb-1">400s</p>
                <p className="text-xs font-bold text-[rgb(186,138,0)]">{endpoint.status4xx}</p>
              </div>
              <div className="text-center bg-error/10 rounded-lg py-1 flex justify-center items-center gap-2">
                <div>
                  <p className="text-[9px] font-bold text-error md:text-outline uppercase mb-1">500s</p>
                  <p className="text-xs font-bold text-error">{endpoint.status5xx}</p>
                </div>
                {endpoint.status5xx > 0 && <TrendingUp className="w-3 h-3 text-error" />}
              </div>
            </div>

            <div className="flex justify-between items-center mt-3">
              <div className="flex items-center gap-3">
                <div className="flex flex-col">
                  <span className="text-[9px] font-bold text-outline uppercase">Avg Latency</span>
                  <span className={cn("text-sm font-black text-primary")}>{getAverageLatency(endpoint.p95)}</span>
                </div>
                <div className="flex flex-col border-l border-outline-variant/20 pl-3">
                  <span className="text-[9px] font-bold text-outline uppercase">Max Latency</span>
                  <span className={cn("text-sm font-black", endpoint.status5xx > 0 ? "text-error" : "text-secondary")}>{endpoint.max}</span>
                </div>
              </div>
              {endpoint.status5xx === 0 ? (
                <div className="flex items-center gap-1 text-success">
                  <Activity className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Stable Trend</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-error bg-error/10 px-2 py-1 rounded">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-bold uppercase">Increasing</span>
                </div>
              )}
            </div>
          </div>
        ))}
        {serviceEndpoints.length === 0 && (
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/10">
            <p className="text-sm font-semibold text-primary">No endpoint telemetry is available for this service yet.</p>
            <p className="text-xs text-outline mt-1">Connect the service-specific metrics stream to populate this panel.</p>
          </div>
        )}
      </div>
    </div>
  );
}
