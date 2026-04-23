export interface Service {
  id: string;
  name: string;
  domain: string;
  status: 'healthy' | 'degraded' | 'critical' | 'latency-risk';
  tps: number;
  latency: string;
  errorRate: string;
  instances: {
    active: number;
    total: number;
  };
  circuit: 'closed' | 'half-open' | 'open';
}

export interface Transaction {
  id: string;
  timestamp: string;
  status: 'success' | 'fail' | '404';
  method: string;
  endpoint: string;
  latency: string;
  retryCount: number;
}

export interface Endpoint {
  serviceId: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  tps: number;
  p95: string;
  max: string;
  status2xx: number;
  status4xx: number;
  status5xx: number;
}
