import { afterEach, describe, expect, it, vi } from 'vitest';
import { affApiClient, getApiBaseUrl } from '../packages/shared/src/apiClient';

describe('apiClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as typeof globalThis & { __AFF_API_BASE_URL__?: string }).__AFF_API_BASE_URL__;
  });

  it('uses default local API base url when injected constant is not present', () => {
    expect(getApiBaseUrl()).toBe('http://localhost:3010');
  });

  it('uses injected API base url when provided', () => {
    (globalThis as typeof globalThis & { __AFF_API_BASE_URL__?: string }).__AFF_API_BASE_URL__ =
      'https://bff.internal';
    expect(getApiBaseUrl()).toBe('https://bff.internal');
  });

  it('fetches services payload from API', async () => {
    const payload = { items: [{ id: 'svc-1' }], total: 1, timestamp: new Date().toISOString() };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => payload
      })
    );

    const response = await affApiClient.getServices();
    expect(response).toEqual(payload);
    expect(fetch).toHaveBeenCalledWith('http://localhost:3010/api/v1/services', expect.any(Object));
  });

  it('calls all client endpoints with expected paths', async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        urls.push(url);
        return {
          ok: true,
          json: async () => ({ ok: true })
        };
      })
    );

    await affApiClient.getHealthLive();
    await affApiClient.getHealthReady();
    await affApiClient.getHealth();
    await affApiClient.getInfo();
    await affApiClient.getVersion();
    await affApiClient.getDependencies();
    await affApiClient.getOverview();
    await affApiClient.getServices();
    await affApiClient.getServiceById('svc/abc');
    await affApiClient.getServiceEndpoints('svc/abc');
    await affApiClient.getTransactions();
    await affApiClient.getTransactions(50);

    expect(urls).toEqual([
      'http://localhost:3010/health/live',
      'http://localhost:3010/health/ready',
      'http://localhost:3010/health',
      'http://localhost:3010/info',
      'http://localhost:3010/version',
      'http://localhost:3010/dependencies',
      'http://localhost:3010/api/v1/overview',
      'http://localhost:3010/api/v1/services',
      'http://localhost:3010/api/v1/services/svc%2Fabc',
      'http://localhost:3010/api/v1/services/svc%2Fabc/endpoints',
      'http://localhost:3010/api/v1/transactions?limit=20',
      'http://localhost:3010/api/v1/transactions?limit=50'
    ]);
  });

  it('throws when API request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503
      })
    );

    await expect(affApiClient.getHealth()).rejects.toThrow('API request failed (503)');
  });
});
