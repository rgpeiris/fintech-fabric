import express from 'express';
import { ENDPOINTS, SERVICES, TRANSACTIONS } from '@aff/shared';
import type { Service, Transaction } from '@aff/shared';

type HealthStatus = 'UP' | 'DOWN' | 'DEGRADED';

interface ServiceTarget {
  id: string;
  name: string;
  baseUrl?: string;
}

interface HubEvent {
  id: number;
  topic: string;
  source: string;
  level: 'INFO' | 'WARN' | 'ERROR';
  timestamp: string;
  payload: Record<string, unknown>;
}

class TtlCache {
  private store = new Map<string, { value: unknown; expiresAt: number }>();
  private hits = 0;
  private misses = 0;

  async getOrSet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const current = this.store.get(key);
    if (current && current.expiresAt > now) {
      this.hits += 1;
      return current.value as T;
    }
    this.misses += 1;
    const value = await loader();
    this.store.set(key, { value, expiresAt: now + ttlMs });
    return value;
  }

  stats() {
    return {
      keys: this.store.size,
      hits: this.hits,
      misses: this.misses,
      hitRatio: this.hits + this.misses === 0 ? 0 : Number((this.hits / (this.hits + this.misses)).toFixed(3))
    };
  }
}

class EventHub {
  private subscribers = new Set<express.Response>();
  private events: HubEvent[] = [];
  private seq = 0;
  private readonly maxEvents = 1000;

  publish(topic: string, source: string, level: HubEvent['level'], payload: Record<string, unknown>) {
    const event: HubEvent = {
      id: ++this.seq,
      topic,
      source,
      level,
      timestamp: new Date().toISOString(),
      payload
    };
    this.events.push(event);
    if (this.events.length > this.maxEvents) {
      this.events.shift();
    }
    const body = `id: ${event.id}\nevent: ${event.topic}\ndata: ${JSON.stringify(event)}\n\n`;
    for (const res of this.subscribers) {
      res.write(body);
    }
  }

  subscribe(res: express.Response) {
    this.subscribers.add(res);
  }

  unsubscribe(res: express.Response) {
    this.subscribers.delete(res);
  }

  recent(topic?: string, limit = 100) {
    const source = topic ? this.events.filter((e) => e.topic === topic) : this.events;
    return source.slice(-Math.max(1, Math.min(limit, 1000)));
  }
}

const app = express();
const cache = new TtlCache();
const hub = new EventHub();

const PORT = Number(process.env.AFF_API_PORT ?? 3010);
const STARTED_AT = new Date().toISOString();
const SERVICE_NAME = 'aff-platform-bff';
const SERVICE_VERSION = process.env.AFF_API_VERSION ?? '1.0.0';
const COMMIT_SHA = process.env.AFF_COMMIT_SHA ?? 'local-dev';
const ENVIRONMENT = process.env.AFF_ENV ?? 'development';

const CACHE_TTL = {
  health: 5_000,
  services: 5_000,
  endpoints: 10_000,
  transactions: 3_000,
  overview: 3_000
} as const;

function parseTargetMap(): Record<string, string> {
  try {
    const raw = process.env.AFF_ACTUATOR_TARGETS;
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed ?? {};
  } catch {
    return {};
  }
}

const targetMap = parseTargetMap();
const serviceTargets: ServiceTarget[] = SERVICES.map((s) => ({
  id: s.id,
  name: s.name,
  baseUrl: targetMap[s.id]
}));

app.use(express.json());
app.use((_req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Correlation-ID');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  next();
});
app.options('*', (_req, res) => res.sendStatus(204));

const parseLatencyMs = (value: string): number => {
  const trimmed = value.trim().toLowerCase();
  if (trimmed.endsWith('ms')) return Number.parseFloat(trimmed.replace('ms', ''));
  if (trimmed.endsWith('s')) return Number.parseFloat(trimmed.replace('s', '')) * 1000;
  return Number.parseFloat(trimmed);
};

const countByStatus = (services: Service[]) =>
  services.reduce(
    (acc, svc) => {
      if (svc.status === 'healthy') acc.healthy += 1;
      if (svc.status === 'latency-risk' || svc.status === 'degraded') acc.degraded += 1;
      if (svc.status === 'critical') acc.critical += 1;
      return acc;
    },
    { healthy: 0, degraded: 0, critical: 0 }
  );

const overallStatus = (services: Service[]): HealthStatus => {
  const status = countByStatus(services);
  if (status.critical > 0 || status.degraded > 0) return 'DEGRADED';
  return 'UP';
};

const dependencies = (services: Service[]) => {
  const hasCritical = services.some((s) => s.status === 'critical');
  return [
    { name: 'postgres-primary', status: hasCritical ? 'DEGRADED' : 'UP', latencyMs: 12 },
    { name: 'redis-cache', status: 'UP', latencyMs: 3 },
    { name: 'kafka-bus', status: hasCritical ? 'DEGRADED' : 'UP', latencyMs: 22 },
    { name: 'payment-rail-external', status: hasCritical ? 'DEGRADED' : 'UP', latencyMs: 145 }
  ];
};

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 2000): Promise<T> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(t);
  }
}

async function resolveServiceHealth(service: Service, target?: ServiceTarget) {
  if (!target?.baseUrl) {
    return {
      id: service.id,
      status: service.status === 'critical' ? 'DOWN' : service.status === 'healthy' ? 'UP' : 'DEGRADED',
      source: 'mock'
    };
  }

  try {
    const response = await cache.getOrSet(`actuator:${service.id}`, CACHE_TTL.health, async () => {
      return fetchJsonWithTimeout<{ status?: string }>(`${target.baseUrl}/actuator/health`);
    });

    const status = String(response.status ?? 'UNKNOWN').toUpperCase();
    return {
      id: service.id,
      status: status === 'UP' ? 'UP' : status === 'DOWN' ? 'DOWN' : 'DEGRADED',
      source: 'actuator'
    };
  } catch {
    return {
      id: service.id,
      status: service.status === 'critical' ? 'DOWN' : service.status === 'healthy' ? 'UP' : 'DEGRADED',
      source: 'fallback'
    };
  }
}

async function getServices() {
  return cache.getOrSet('services:list', CACHE_TTL.services, async () => SERVICES);
}

async function getTransactions(limit: number) {
  return cache.getOrSet(`tx:${limit}`, CACHE_TTL.transactions, async () => TRANSACTIONS.slice(0, limit));
}

async function getOverview() {
  return cache.getOrSet('overview:kpis', CACHE_TTL.overview, async () => {
    const services = await getServices();
    const totalTps = services.reduce((sum, s) => sum + s.tps, 0);
    const failedTx = TRANSACTIONS.filter((t) => t.status === 'fail').length;
    const successRate = ((TRANSACTIONS.length - failedTx) / Math.max(TRANSACTIONS.length, 1)) * 100;
    const avgLatencyMs =
      services.reduce((sum, s) => sum + parseLatencyMs(s.latency), 0) / Math.max(services.length, 1);

    return {
      totals: {
        tps: totalTps,
        services: services.length,
        successRate: Number(successRate.toFixed(2)),
        avgLatencyMs: Number(avgLatencyMs.toFixed(2))
      },
      status: countByStatus(services),
      timestamp: new Date().toISOString()
    };
  });
}

function publishSyntheticLog() {
  const service = SERVICES[Math.floor(Math.random() * SERVICES.length)];
  const level: HubEvent['level'] =
    service.status === 'critical' ? 'ERROR' : service.status === 'healthy' ? 'INFO' : 'WARN';

  hub.publish('logs', service.id, level, {
    message: `${service.name} heartbeat`,
    tps: service.tps,
    latency: service.latency,
    status: service.status
  });
}

setInterval(publishSyntheticLog, 2500);

// Operational endpoints
app.get('/health/live', (_req, res) => {
  res.status(200).json({ status: 'UP', service: SERVICE_NAME, timestamp: new Date().toISOString() });
});

app.get('/health/ready', async (_req, res) => {
  const services = await getServices();
  const dep = dependencies(services);
  const ready = dep.every((d) => d.status !== 'DOWN');
  res.status(ready ? 200 : 503).json({
    status: ready ? 'UP' : 'DOWN',
    checks: dep,
    timestamp: new Date().toISOString()
  });
});

app.get('/health', async (_req, res) => {
  const services = await getServices();
  res.status(200).json({
    status: overallStatus(services),
    service: SERVICE_NAME,
    counts: countByStatus(services),
    dependencies: dependencies(services),
    timestamp: new Date().toISOString()
  });
});

app.get('/metrics', async (_req, res) => {
  const services = await getServices();
  const totalTps = services.reduce((sum, s) => sum + s.tps, 0);
  const avgLatencyMs =
    services.reduce((sum, s) => sum + parseLatencyMs(s.latency), 0) / Math.max(services.length, 1);
  const failureRate =
    TRANSACTIONS.filter((t) => t.status === 'fail').length / Math.max(TRANSACTIONS.length, 1);
  const c = countByStatus(services);
  const lines = [
    '# HELP aff_service_total Total number of services',
    '# TYPE aff_service_total gauge',
    `aff_service_total ${services.length}`,
    '# HELP aff_service_healthy Total healthy services',
    '# TYPE aff_service_healthy gauge',
    `aff_service_healthy ${c.healthy}`,
    '# HELP aff_service_degraded Total degraded services',
    '# TYPE aff_service_degraded gauge',
    `aff_service_degraded ${c.degraded}`,
    '# HELP aff_service_critical Total critical services',
    '# TYPE aff_service_critical gauge',
    `aff_service_critical ${c.critical}`,
    '# HELP aff_total_tps Total throughput across services',
    '# TYPE aff_total_tps gauge',
    `aff_total_tps ${totalTps}`,
    '# HELP aff_avg_latency_ms Average service latency in milliseconds',
    '# TYPE aff_avg_latency_ms gauge',
    `aff_avg_latency_ms ${avgLatencyMs.toFixed(2)}`,
    '# HELP aff_transaction_failure_rate Failure ratio in recent transactions',
    '# TYPE aff_transaction_failure_rate gauge',
    `aff_transaction_failure_rate ${failureRate.toFixed(4)}`
  ];
  res.type('text/plain').status(200).send(`${lines.join('\n')}\n`);
});

app.get('/info', (_req, res) => {
  res.status(200).json({
    service: SERVICE_NAME,
    version: SERVICE_VERSION,
    commit: COMMIT_SHA,
    environment: ENVIRONMENT,
    startedAt: STARTED_AT
  });
});

app.get('/version', (_req, res) => {
  res.status(200).json({ version: SERVICE_VERSION, commit: COMMIT_SHA });
});

app.get('/dependencies', async (_req, res) => {
  const services = await getServices();
  res.status(200).json({
    status: overallStatus(services),
    dependencies: dependencies(services),
    timestamp: new Date().toISOString()
  });
});

// Event hub + streaming
app.get('/bff/v1/events/stream', (req, res) => {
  const topic = typeof req.query.topic === 'string' ? req.query.topic : undefined;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  hub.subscribe(res);

  const replay = hub.recent(topic, 30);
  for (const event of replay) {
    res.write(`id: ${event.id}\nevent: ${event.topic}\ndata: ${JSON.stringify(event)}\n\n`);
  }

  const heartbeat = setInterval(() => {
    res.write(`event: ping\ndata: {"ts":"${new Date().toISOString()}"}\n\n`);
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    hub.unsubscribe(res);
  });
});

app.get('/bff/v1/logs/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  hub.subscribe(res);

  const replay = hub.recent('logs', 30);
  for (const event of replay) {
    res.write(`id: ${event.id}\nevent: logs\ndata: ${JSON.stringify(event)}\n\n`);
  }

  const heartbeat = setInterval(() => {
    res.write(`event: ping\ndata: {"ts":"${new Date().toISOString()}"}\n\n`);
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    hub.unsubscribe(res);
  });
});

app.get('/bff/v1/logs/recent', (req, res) => {
  const serviceId = typeof req.query.serviceId === 'string' ? req.query.serviceId : undefined;
  const limit = Number.parseInt(String(req.query.limit ?? 50), 10);
  const logs = hub.recent('logs', Number.isNaN(limit) ? 50 : limit);
  res.status(200).json({
    items: serviceId ? logs.filter((l) => l.source === serviceId) : logs,
    total: logs.length
  });
});

app.post('/bff/v1/events/publish', (req, res) => {
  const topic = String(req.body?.topic ?? 'custom');
  const source = String(req.body?.source ?? 'external');
  const level = String(req.body?.level ?? 'INFO').toUpperCase() as HubEvent['level'];
  const payload = typeof req.body?.payload === 'object' && req.body.payload ? req.body.payload : {};
  hub.publish(topic, source, level, payload as Record<string, unknown>);
  res.status(202).json({ ok: true });
});

// BFF endpoints consumed by UI widgets
app.get('/bff/v1/overview/meta', (_req, res) => {
  res.status(200).json({
    generatedAt: new Date().toISOString(),
    environment: ENVIRONMENT,
    service: SERVICE_NAME
  });
});

app.get('/bff/v1/overview/kpis', async (_req, res) => {
  const data = await getOverview();
  res.status(200).json(data);
});

app.get('/bff/v1/services', async (_req, res) => {
  const services = await getServices();
  const statusByService = await Promise.all(
    services.map((s) => resolveServiceHealth(s, serviceTargets.find((t) => t.id === s.id)))
  );
  const statusMap = new Map(statusByService.map((s) => [s.id, s]));
  const merged = services.map((svc) => {
    const h = statusMap.get(svc.id);
    const mappedStatus =
      h?.status === 'UP' ? 'healthy' : h?.status === 'DOWN' ? 'critical' : svc.status === 'healthy' ? 'latency-risk' : svc.status;
    return { ...svc, status: mappedStatus, healthSource: h?.source ?? 'mock' };
  });
  res.status(200).json({ items: merged, total: merged.length, timestamp: new Date().toISOString() });
});

app.get('/bff/v1/services/:id', async (req, res) => {
  const services = await getServices();
  const item = services.find((s) => s.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Service not found' });
  return res.status(200).json(item);
});

app.get('/bff/v1/services/:id/endpoints', async (req, res) => {
  const items = await cache.getOrSet(`svc-endpoints:${req.params.id}`, CACHE_TTL.endpoints, async () =>
    ENDPOINTS.filter((e) => e.serviceId === req.params.id)
  );
  res.status(200).json({
    items,
    total: items.length,
    serviceId: req.params.id,
    timestamp: new Date().toISOString()
  });
});

app.get('/bff/v1/transactions/recent', async (req, res) => {
  const limit = Number.parseInt(String(req.query.limit ?? 20), 10);
  const safeLimit = Number.isNaN(limit) ? 20 : Math.max(1, Math.min(limit, 100));
  const items = await getTransactions(safeLimit);
  for (const tx of items as Transaction[]) {
    hub.publish('transactions', tx.id, tx.status === 'fail' ? 'ERROR' : 'INFO', {
      endpoint: tx.endpoint,
      status: tx.status,
      latency: tx.latency
    });
  }
  res.status(200).json({
    items,
    total: TRANSACTIONS.length,
    timestamp: new Date().toISOString()
  });
});

app.get('/bff/v1/cache/stats', (_req, res) => {
  res.status(200).json(cache.stats());
});

// Compatibility aliases for existing UI routes
app.get('/api/v1/overview', async (_req, res) => {
  const data = await getOverview();
  res.status(200).json(data);
});

app.get('/api/v1/services', async (_req, res) => {
  const services = await getServices();
  res.status(200).json({ items: services, total: services.length, timestamp: new Date().toISOString() });
});

app.get('/api/v1/services/:id', async (req, res) => {
  const services = await getServices();
  const item = services.find((s) => s.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Service not found' });
  return res.status(200).json(item);
});

app.get('/api/v1/services/:id/endpoints', async (req, res) => {
  const items = ENDPOINTS.filter((e) => e.serviceId === req.params.id);
  return res.status(200).json({
    items,
    total: items.length,
    serviceId: req.params.id,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/v1/transactions', async (req, res) => {
  const limit = Number.parseInt(String(req.query.limit ?? 20), 10);
  const safeLimit = Number.isNaN(limit) ? 20 : Math.max(1, Math.min(limit, 100));
  const items = await getTransactions(safeLimit);
  return res.status(200).json({
    items,
    total: TRANSACTIONS.length,
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`[AFF BFF] listening on http://localhost:${PORT}`);
  console.log('[AFF BFF] SSE stream: /bff/v1/events/stream');
  console.log('[AFF BFF] Log stream: /bff/v1/logs/stream');
});
