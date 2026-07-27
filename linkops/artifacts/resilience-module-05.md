# Production Readiness Resilience & Circuit Breaker Architecture

## 1. Circuit Breaker State Machine & Flow

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: Error Threshold > 50% (3s window)
    Open --> HalfOpen: Reset Timeout Expired (30s)
    HalfOpen --> Closed: Success Rate > 90% (5 probe requests)
    HalfOpen --> Open: Single Probe Request Failure
```

---

## 2. Opossum Circuit Breaker Implementation

```typescript
import CircuitBreaker from 'opossum';

const circuitOptions = {
  timeout: 3000, // 3s HTTP call timeout
  errorThresholdPercentage: 50, // Open circuit if 50% requests fail
  resetTimeout: 30000, // Wait 30s before attempting half-open probe
  capacity: 10 // Max concurrent requests allowed (Bulkhead isolation)
};

export function createResilientAdapter<T>(
  action: (...args: any[]) => Promise<T>,
  fallbackFn: (...args: any[]) => Promise<T>
) {
  const breaker = new CircuitBreaker(action, circuitOptions);
  
  breaker.fallback(fallbackFn);
  
  breaker.on('open', () => console.warn('Circuit Breaker state changed to OPEN'));
  breaker.on('halfOpen', () => console.info('Circuit Breaker state changed to HALF-OPEN'));
  breaker.on('close', () => console.info('Circuit Breaker state changed to CLOSED'));

  return breaker;
}
```

---

## 3. Exponential Backoff with Full Jitter Specification

```typescript
export async function executeWithRetry<T>(
  operation: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 100
): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await operation();
    } catch (error) {
      attempt++;
      if (attempt > maxRetries) throw error;
      
      // Calculate exponential delay with random full jitter
      const exponentialDelay = baseDelayMs * Math.pow(2, attempt);
      const jitteredDelay = Math.floor(Math.random() * exponentialDelay);
      
      await new Promise((resolve) => setTimeout(resolve, jitteredDelay));
    }
  }
}
```
