# Production Readiness Observability & Metrics Plan

## 1. Prometheus Metrics Endpoint Contract (`GET /metrics`)

```typescript
import client from 'prom-client';

// Enable default OS process metrics (CPU, RAM, Event Loop lag)
client.collectDefaultMetrics({ prefix: 'linkops_' });

// RED Method HTTP Metrics
export const httpRequestCounter = new client.Counter({
  name: 'linkops_http_requests_total',
  help: 'Total number of HTTP requests processed',
  labelNames: ['method', 'route', 'status_code']
});

export const httpRequestDurationHistogram = new client.Histogram({
  name: 'linkops_http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5]
});

export const activeDbConnectionsGauge = new client.Gauge({
  name: 'linkops_active_db_connections',
  help: 'Number of active PostgreSQL connection pool slots in use'
});
```

---

## 2. Structured JSON Logging Contract (Pino)

```json
{
  "level": 30,
  "time": "2026-07-22T19:18:00.123Z",
  "pid": 4812,
  "hostname": "prod-app-worker-01",
  "service": "linkops-api",
  "environment": "production",
  "traceId": "req_8f92a10b4c73",
  "method": "POST",
  "url": "/api/urls",
  "statusCode": 201,
  "responseTimeMs": 14.2,
  "msg": "HTTP POST /api/urls 201 Created in 14.2ms"
}
```

---

## 3. Correlation ID Tracing Middleware

```typescript
import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export function traceCorrelationMiddleware(req: Request, res: Response, next: NextFunction) {
  const traceId = (req.headers['x-request-id'] as string) || `req_${uuidv4().replace(/-/g, '').substring(0, 12)}`;
  req.headers['x-request-id'] = traceId;
  res.setHeader('X-Request-ID', traceId);
  next();
}
```
