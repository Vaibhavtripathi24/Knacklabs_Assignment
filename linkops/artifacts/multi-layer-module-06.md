# Multi-Layer Distributed System Debugging & Root Cause Analysis (Module 06)

## 1. System Boundary Architecture & Handoff Contracts

```mermaid
graph TD
    Client[API Client / User Browser] --> API[FastAPI Web Server / Port 8080]
    API -->|1. Cache Read/Write| Redis[(Redis 7 Cache / Port 6379)]
    API -->|2. Connection Pool| Postgres[(PostgreSQL 15 DB / Port 5432)]
    Worker[Celery Background Worker] -->|3. Job Queue| Redis
    Worker -->|4. Separate DB Connection Pool| Postgres
```

---

## 2. Bug #9 Investigation: Cache Invalidation Failure on Delete

### Symptoms & Observed Failure Mode
Deleted links (`DELETE /links/:id`) return `200 OK` and are removed from PostgreSQL, but `GET /:shortCode` continues to redirect users for up to 5 minutes after deletion.

### Vertical Request Trace Analysis
1. `DELETE /links/:id` reaches the API router handler.
2. Handler invokes `db.delete(id)` which executes `DELETE FROM links WHERE id = :id` in PostgreSQL. Record deleted successfully.
3. Handler returns `HTTP 200 OK` to the client.
4. **Missing Handoff Step:** Handler does **NOT** invalidate `cache.del(cacheKey(id))` in Redis.
5. Subsequent `GET /:shortCode` hits API -> checks Redis cache first -> finds unexpired cached URL payload -> returns HTTP 302 Redirect to user.

### Component Isolation & Root Cause
Each individual component operated strictly according to specification:
- PostgreSQL correctly deleted the record.
- Redis correctly served cached keys until TTL expiration.
- API Delete Endpoint correctly returned 200 after database operation.
- **Root Cause:** Missing cache invalidation call contract between API Delete route and Redis cache layer.

### Multi-Layer Fix Implementation
In `src/routes/links.ts`, insert explicit Redis cache key deletion immediately following successful database deletion:

```typescript
// Fix for Bug #9: Explicit Cache Invalidation on Delete
export async function deleteLink(req: Request, res: Response) {
  const { id } = req.params;
  await db.links.delete(id);
  
  // Explicitly purge cached shortcode key from Redis
  const shortCode = await getShortCodeById(id);
  if (shortCode) {
    await redis.del(`link:${shortCode}`);
  }
  
  return res.status(200).json({ success: true });
}
```

---

## 3. Bug #10 Investigation: Queue Retry Storm & Connection Pool Exhaustion

### Symptoms & Observed Failure Mode
The entire API becomes completely unresponsive without crashing or logging explicit errors. All incoming HTTP requests hang indefinitely and synthetic health checks time out.

### Causation Chain (12-Step Propagation)
1. Background Celery worker job fails due to transient error.
2. Worker immediately retries job without backoff delay (`retry_delay = 0`).
3. Each retry attempt checks out a database connection from the shared application connection pool.
4. Retry hits identical error condition and fails immediately.
5. Worker retries in a tight infinite loop without maximum retry threshold (`max_retries = infinity`).
6. Connection pool (e.g. 20 connections max) is exhausted within seconds by worker retries.
7. Worker holds checked-out connections without releasing them back to the pool prior to retrying.
8. Incoming API HTTP requests attempt to acquire database connections.
9. All 20 connections are locked by worker retries; API HTTP request threads block indefinitely waiting for available connections.
10. API server stops processing HTTP traffic (0 available pool capacity).
11. Synthetic health check endpoints fail due to database ping timeout.
12. Monitoring flags entire application cluster as offline.

### Multi-Layer 3-Part Remediation Architecture

#### Part 1: Exponential Backoff Retry Policy
Configure Celery worker retries with exponential backoff (`delay = initial_delay * 2^attempt`):

```python
# Celery worker retry configuration
@app.task(bind=True, max_retries=5, default_retry_delay=2)
def process_background_job(self, data):
    try:
        execute_job(data)
    except Exception as exc:
        # Exponential backoff delay: 2s, 4s, 8s, 16s, 32s
        countdown = 2 ** self.request.retries
        raise self.retry(exc=exc, countdown=countdown)
```

#### Part 2: Dead-Letter Queue (DLQ) & Max Retries
Set `max_retries = 5`. Upon 5th consecutive failure, route unprocessible payload to a Dead-Letter Queue (`dlq_messages`) for operator triage without looping indefinitely.

#### Part 3: Connection Pool Resource Bulkhead (Isolation)
Isolate connection pools so API and Background Worker cannot starve each other:
- **API Connection Pool:** Max 15 connections reserved strictly for HTTP web threads.
- **Worker Connection Pool:** Max 5 connections reserved strictly for Celery worker processes.

---

## 4. Verification & Testing Plan

1. **Bug #9 Verification:**
   - Execute `DELETE /links/123`.
   - Immediately execute `GET /abc` (shortcode for link 123).
   - Confirm immediate `HTTP 404 Not Found` response without waiting for 5-minute cache TTL expiration.

2. **Bug #10 Verification:**
   - Inject deliberate exception in background Celery job.
   - Observe worker retry log timestamps: verify intervals double (2s, 4s, 8s, 16s, 32s) before routing job to DLQ after 5 retries.
   - Execute 100 concurrent `GET /health` requests during worker retry cycle: verify `HTTP 200 OK` response with 0 connection wait latency.
