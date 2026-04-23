import type {
  EndpointsResponse,
  HealthLiveResponse,
  HealthResponse,
  OverviewResponse,
  ServicesResponse,
  TransactionsResponse
} from './apiTypes';

export function getApiBaseUrl() {
  const env = (globalThis as typeof globalThis & { __AFF_API_BASE_URL__?: string }).__AFF_API_BASE_URL__;
  if (env && typeof env === 'string') return env;
  return 'http://localhost:3010';
}

async function getJson<T>(path: string): Promise<T> {
  const base = getApiBaseUrl();
  const response = await fetch(`${base}${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' }
  });

  if (!response.ok) {
    throw new Error(`API request failed (${response.status}): ${path}`);
  }

  return (await response.json()) as T;
}

export const affApiClient = {
  getHealthLive: () => getJson<HealthLiveResponse>('/health/live'),
  getHealthReady: () => getJson<HealthLiveResponse>('/health/ready'),
  getHealth: () => getJson<HealthResponse>('/health'),
  getInfo: () => getJson<Record<string, string>>('/info'),
  getVersion: () => getJson<Record<string, string>>('/version'),
  getDependencies: () => getJson<Record<string, unknown>>('/dependencies'),
  getOverview: () => getJson<OverviewResponse>('/api/v1/overview'),
  getServices: () => getJson<ServicesResponse>('/api/v1/services'),
  getServiceById: (id: string) => getJson(`/api/v1/services/${encodeURIComponent(id)}`),
  getServiceEndpoints: (id: string) =>
    getJson<EndpointsResponse>(`/api/v1/services/${encodeURIComponent(id)}/endpoints`),
  getTransactions: (limit = 20) =>
    getJson<TransactionsResponse>(`/api/v1/transactions?limit=${encodeURIComponent(String(limit))}`)
};
