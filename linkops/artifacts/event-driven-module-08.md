# System Design Fundamentals Event-Driven Architecture & CQRS Plan

## 1. CQRS Event-Driven Topology

```mermaid
graph TD
    Client[HTTP Client / API Gateway] --> CommandAPI[Write Command API]
    CommandAPI --> MainDB[(PostgreSQL Primary DB)]
    CommandAPI --> KafkaBus[Kafka / Event Bus - Topic: url-events]
    
    KafkaBus --> Consumer[Event Consumer Worker]
    Consumer --> AnalyticsDB[(ClickHouse Analytics Read DB)]
    
    Client --> QueryAPI[Read Query API]
    QueryAPI --> AnalyticsDB
```

---

## 2. Kafka Event Consumer & Idempotent Handler (`eventConsumer.ts`)

```typescript
export interface UrlClickEvent {
  eventId: string;
  shortCode: string;
  timestamp: string;
  ipAddress: string;
  userAgent: string;
}

export async function processClickEvent(event: UrlClickEvent, processedEvents: Set<string>): Promise<boolean> {
  // Enforce idempotency to prevent duplicate event processing
  if (processedEvents.has(event.eventId)) {
    console.log(`[IDEMPOTENCY] Event ${event.eventId} already processed. Skipping.`);
    return true;
  }

  // Insert into analytical read model (ClickHouse / Redis OLAP)
  processedEvents.add(event.eventId);
  console.log(`[EVENT PROCESSED] Code: ${event.shortCode} at ${event.timestamp}`);
  return true;
}
```

---

## 3. Reliability & Outbox Pattern

1. **Transactional Outbox**: Save domain events to a local `outbox` table in PostgreSQL in the same database transaction as the primary record insert.
2. **Debezium CDC (Change Data Capture)**: Stream outbox table changes directly to Kafka topics to guarantee 100% event delivery without dual-write race conditions.
3. **Dead Letter Queue (DLQ)**: Route failed event payloads to `url-events-dlq` after 3 exponential retries for offline inspection.
