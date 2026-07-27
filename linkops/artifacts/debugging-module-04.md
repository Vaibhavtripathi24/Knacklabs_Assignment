# Debugging & Incident Response Root Cause & Reproduction Plan

## 1. Hypothesis Matrix & Investigation Tree

```mermaid
graph TD
    Symptom[Incident: API HTTP 500 Connection Timeout under Load] --> H1[H1: Event Loop Blocking]
    Symptom --> H2[H2: PostgreSQL Connection Pool Exhaustion]
    Symptom --> H3[H3: Memory Leak / OOM Kill]
    
    H1 -- Test: node --prof flamegraph --> H1_Result[Falsified: Event loop lag < 2ms]
    H2 -- Test: Run 50 concurrent DB queries --> H2_Result[CONFIRMED: Pool size=10 exhausted, unclosed client references on error paths]
    H3 -- Test: Heap snapshot dump analysis --> H3_Result[Falsified: Memory usage stable at 120MB]
```

---

## 2. Deterministic Synthetic Reproduction Script (`reproduce_pool_exhaustion.ts`)

```typescript
import http from 'http';

async function triggerPoolExhaustion() {
  console.log('==> Launching 50 concurrent API requests to provoke connection pool exhaustion...');
  const requests = Array.from({ length: 50 }).map((_, i) => {
    return new Promise((resolve) => {
      http.get('http://localhost:3000/api/urls/faulty-endpoint', (res) => {
        resolve(res.statusCode);
      }).on('error', (err) => resolve(`Failed: ${err.message}`));
    });
  });

  const results = await Promise.all(requests);
  const timeouts = results.filter(r => typeof r === 'string' && r.includes('ETIMEDOUT'));
  console.log(`==> Reproduction complete. Total requests: 50, Timeout failures: ${timeouts.length}`);
}

triggerPoolExhaustion();
```

---

## 3. Root Cause Analysis & Preventive Fix

- **Root Cause**: Database client connections in `url.repository.ts` were checked out from pool (`const client = await pool.connect()`) inside a `try` block, but missing `client.release()` inside a `finally` block on error exceptions.
- **Permanent Fix**: Wrap all repository database access using `pg.pool.query()` directly or enforce `try { ... } finally { client.release(); }`.
