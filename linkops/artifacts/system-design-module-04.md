# System Design Architecture: High-Availability URL Shortener (100k QPS Caching)

## 1. High-Availability Caching System Architecture

```mermaid
graph TD
    Client[HTTP Client / Browser] --> LB[Layer 7 Load Balancer]
    LB --> App1[App Service Instance 1]
    LB --> App2[App Service Instance 2]
    App1 --> Redis[(Redis Cluster Primary / Replicas)]
    App2 --> Redis
    Redis -- Cache Miss --> DB_Replica[(PostgreSQL Read Replica)]
    App1 -- Writes / Inserts --> DB_Primary[(PostgreSQL Primary)]
    DB_Primary -- Asynchronous Replication --> DB_Replica
```

---

## 2. Redis Cache-Aside Implementation Contract

```typescript
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);
const CACHE_TTL_SECONDS = 86400; // 24 Hours

export async function resolveShortUrl(shortCode: string): Promise<string | null> {
  const cacheKey = `url:short:${shortCode}`;
  
  // 1. Check Redis Cache
  const cachedUrl = await redis.get(cacheKey);
  if (cachedUrl) {
    return cachedUrl; // Cache Hit
  }
  
  // 2. Cache Miss: Fallback to DB Read Replica
  const urlRecord = await db.urls.findUnique({
    where: { shortCode }
  });
  
  if (!urlRecord) {
    return null; // 404 Not Found
  }
  
  // 3. Write back to Redis with 24-hour TTL (Cache-Aside)
  await redis.setex(cacheKey, CACHE_TTL_SECONDS, urlRecord.originalUrl);
  
  return urlRecord.originalUrl;
}
```

---

## 3. Stampede Protection & Memory Eviction Policy

1. **Memory Eviction Policy**: Configured `maxmemory-policy volatile-lru` to automatically evict least recently used keys with TTL when Redis RAM threshold (80%) is reached.
2. **Cache Stampede Prevention**: Use single-flight query locking via Redis `SET key lock NX EX 5` to prevent 10,000 concurrent cache miss requests from overwhelming PostgreSQL on hot URL lookups.
3. **Invalidation Strategy**: Write-through cache eviction on `DELETE /api/urls/:code` to delete `url:short:{shortCode}` instantly.
