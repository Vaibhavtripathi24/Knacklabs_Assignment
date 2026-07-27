# System Design Fundamentals Distributed Transactions & Saga Pattern Plan

## 1. Orchestrated Saga Pattern Topology

```mermaid
graph TD
    Client[Client / API Gateway] --> SagaOrchestrator[Saga Orchestration Engine]
    
    SagaOrchestrator -- Step 1: Provision Link --> LinkService[Link Service]
    LinkService -- Failure --> Cancel1[Compensating Action: De-provision Link]
    
    SagaOrchestrator -- Step 2: Charge Subscription --> PaymentService[Payment Gateway Service]
    PaymentService -- Failure --> Cancel2[Compensating Action: Refund Charge]
    
    SagaOrchestrator -- Step 3: Allocate Storage --> AnalyticsService[Analytics Service]
    AnalyticsService -- Failure --> TriggerCompensations[Trigger Rollback Compensating Actions]
```

---

## 2. Saga State Machine & Compensating Action Implementation (`sagaOrchestrator.ts`)

```typescript
export interface SagaStep {
  name: string;
  execute: () => Promise<boolean>;
  compensate: () => Promise<boolean>;
}

export async function runDistributedSaga(steps: SagaStep[]): Promise<boolean> {
  const executedSteps: SagaStep[] = [];

  for (const step of steps) {
    try {
      console.log(`[SAGA] Executing step: ${step.name}`);
      const success = await step.execute();
      if (!success) {
        throw new Error(`Step ${step.name} failed execution`);
      }
      executedSteps.push(step);
    } catch (err) {
      console.error(`[SAGA FAILURE] Step ${step.name} failed. Initiating compensating transactions...`);
      await rollbackSaga(executedSteps);
      return false;
    }
  }

  console.log('[SAGA SUCCESS] All distributed transaction steps completed successfully.');
  return true;
}

async function rollbackSaga(executedSteps: SagaStep[]): Promise<void> {
  // Compensating actions executed in reverse topological order
  for (const step of executedSteps.slice().reverse()) {
    console.log(`[COMPENSATING ACTION] Rolling back step: ${step.name}`);
    await step.compensate();
  }
}
```

---

## 3. Distributed Lock & Timeout Fencing

1. **Redlock Distributed Mutex**: Acquire 5-second TTL Redis lock during critical section state transitions.
2. **Idempotent Compensating Actions**: All `compensate()` methods MUST be idempotent and safe to invoke multiple times during network partition retries.
3. **Dead Letter Queue Escrow**: Unrecoverable saga failures trigger manual reconciliation alerts on `#ops-reconciliation`.
