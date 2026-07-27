# System Design Database Sharding & Horizontal Partitioning Plan

## 1. Consistent Hashing Database Sharding Architecture

```mermaid
graph TD
    Client[HTTP API Request] --> Router[Shard Router Service]
    Router -- MurmurHash3(shortCode) % 16 --> Ring{Consistent Hashing Ring}
    Ring -- Hash Range 0-3 --> Shard0[(PostgreSQL Shard 0)]
    Ring -- Hash Range 4-7 --> Shard1[(PostgreSQL Shard 1)]
    Ring -- Hash Range 8-11 --> Shard2[(PostgreSQL Shard 2)]
    Ring -- Hash Range 12-15 --> Shard3[(PostgreSQL Shard 3)]
```

---

## 2. Shard Router Implementation Specification

```typescript
import crypto from 'crypto';

export interface ShardConfig {
  id: number;
  connectionString: string;
}

const SHARD_NODES: ShardConfig[] = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  connectionString: process.env[`POSTGRES_SHARD_${i}_URL`] || `postgres://localhost:5432/shard_${i}`
}));

export function getShardId(shortCode: string, totalShards = 16): number {
  const hash = crypto.createHash('md5').update(shortCode).digest('hex');
  const numericHash = parseInt(hash.substring(0, 8), 16);
  return numericHash % totalShards;
}

export function getShardConnection(shortCode: string): ShardConfig {
  const shardId = getShardId(shortCode);
  return SHARD_NODES[shardId];
}
```

---

## 3. Resharding & Cross-Shard Query Protocol

1. **Cross-Shard Query Mitigation**:
   - Primary read/write routes operate strictly via `shortCode` hash lookup targeting a single shard connection.
   - Analytics aggregations utilize asynchronous Debezium CDC (Change Data Capture) streaming into a central Snowflake / BigQuery warehouse to prevent cross-shard `JOIN` latency.
2. **Cluster Expansion (16 -> 32 Shards)**:
   - Use consistent hashing virtual nodes (100 vnodes per physical shard) to minimize data movement.
   - Only $1 / 32 \approx 3.125\%$ of total keys are remapped during node additions.
