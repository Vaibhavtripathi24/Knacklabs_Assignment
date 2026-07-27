# System Design Fundamentals Capstone & High-Availability Operations

## 1. System Architecture Overview

```mermaid
graph TD
    Client[Global Clients] --> GeoDNS[Route 53 GeoDNS / Anycast BGP]
    
    subgraph Primary Region (US-East)
        GeoDNS --> ALB1[Application Load Balancer]
        ALB1 --> API1[API Gateway Service Nodes]
        API1 --> RedisCluster[Redis Sentinel / Cluster Cache]
        API1 --> PostgresShards[PostgreSQL Database Shards (Shards 1-16)]
        API1 --> Kafka[Kafka Event Bus / Debezium Outbox]
        Kafka --> Worker1[Background Worker Nodes]
        Worker1 --> ClickHouse[ClickHouse OLAP Analytics]
    end

    subgraph Disaster Recovery Region (EU-West)
        GeoDNS -. Failover .-> ALB2[Application Load Balancer]
        PostgresShards -- Async Replication --> SecondaryPostgres[PostgreSQL Secondary Shards]
    end
```

---

## 2. Multi-Service Container Topology (`docker-compose.yml`)

```yaml
version: '3.8'

services:
  api:
    build:
      context: .
      dockerfile: Dockerfile.api
    ports:
      - "3000:3000"
    environment:
      - REDIS_URL=redis://redis:6379
      - DATABASE_URL=postgres://user:pass@db:5432/linkops
    depends_on:
      - redis
      - db

  worker:
    build:
      context: .
      dockerfile: Dockerfile.worker
    environment:
      - REDIS_URL=redis://redis:6379
      - KAFKA_BROKERS=kafka:9092
    depends_on:
      - redis
      - db
      - kafka

  redis:
    image: redis:7-alpine
    command: redis-server --maxmemory 2gb --maxmemory-policy volatile-lru
    ports:
      - "6379:6379"

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: linkops
      POSTGRES_USER: user
      POSTGRES_PASSWORD: pass
    ports:
      - "5432:5432"

  kafka:
    image: confluentinc/cp-kafka:7.3.0
    ports:
      - "9092:9092"
```

---

## 3. High Availability & Operational SLA Targets

1. **Availability SLA**: 99.99% Uptime (< 52.6 minutes downtime per year).
2. **Read Latency P99**: < 20ms globally (served via Redis cache-aside & CDN edge nodes).
3. **Write Latency P99**: < 100ms across consistent hash database shards.
4. **Zero-Downtime Rollouts**: Blue-Green deployment strategy with automated canary validation and instant rollback triggers on error rate > 0.1%.
