import type { Endpoint, Service, Transaction } from './types';

export interface HealthLiveResponse {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  service: string;
  timestamp: string;
}

export interface DependencyHealth {
  name: string;
  status: 'UP' | 'DOWN' | 'DEGRADED';
  latencyMs: number;
}

export interface HealthResponse {
  status: 'UP' | 'DOWN' | 'DEGRADED';
  service: string;
  counts: {
    healthy: number;
    degraded: number;
    critical: number;
  };
  dependencies: DependencyHealth[];
  timestamp: string;
}

export interface ServicesResponse {
  items: Service[];
  total: number;
  timestamp: string;
}

export interface EndpointsResponse {
  items: Endpoint[];
  total: number;
  serviceId: string;
  timestamp: string;
}

export interface TransactionsResponse {
  items: Transaction[];
  total: number;
  timestamp: string;
}

export interface OverviewResponse {
  totals: {
    tps: number;
    services: number;
    successRate: number;
    avgLatencyMs: number;
  };
  status: {
    healthy: number;
    degraded: number;
    critical: number;
  };
  timestamp: string;
}
