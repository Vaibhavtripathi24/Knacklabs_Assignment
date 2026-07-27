# RFC: API Rate Limiting Architecture

## Problem Statement
Over the past month, unthrottled API traffic has degraded service reliability for all external consumers. In one incident, a single customer unintentionally issued 50,000 requests/minute, driving API response latencies from 120ms to 4.5 seconds across the platform. The on-call engineer was forced to wake up at 2 AM to manually revoke the customer's API key. 

Furthermore, our product roadmap requires launching a paid tier with guaranteed tier-based SLA limits (e.g. 100 requests/min for Free vs 1,000 requests/min for Paid). We currently lack an automated rate limiting infrastructure to enforce these boundaries or protect platform stability.

---

## Proposed Approach
We propose deploying a distributed **Token Bucket Rate Limiter** at the API Gateway layer using a shared **Redis** store.

```mermaid
graph TD
    Client[External API Client] --> Gateway[API Gateway Middleware]
    Gateway -- Token Bucket Check --> Redis[(Central Redis Cluster)]
    Redis -- Allowed (Tokens Remaining) --> Backend[App Services]
    Redis -- Exceeded (0 Tokens) --> HTTP429[HTTP 429 Too Many Requests]
```

- **Architecture Placement**: The rate limiting check executes as a lightweight middleware at the API Gateway before requests reach backend application workers.
- **Algorithm**: Token Bucket algorithm. Each client API key is granted a bucket capacity $C$ that refills at rate $R$ tokens/second. This accommodates short burst traffic while capping sustained throughput.
- **Storage Layer**: Centralized Redis cluster evaluating state via atomic Lua scripts to prevent race conditions across parallel gateway instances.

---

## Alternatives Considered

### Alternative 1: Local In-Memory Fixed Window Rate Limiting
- **Description**: Each API gateway worker node maintains an in-memory counter using a fixed 1-minute time window.
- **Pros**: Zero network overhead; simple implementation without additional infrastructure dependencies.
- **Cons**: Severe state skew across auto-scaled gateway instances (a client could make $N$ requests on worker A and $N$ requests on worker B, doubling their allowed budget). Does not support burst capacity.

### Alternative 2: In-App Database Rate Limiting (PostgreSQL)
- **Description**: Record request timestamps directly in the existing relational database and query using sliding time windows.
- **Pros**: Avoids introducing Redis as a new infrastructure component.
- **Cons**: Heavy database I/O overhead. Performing `SELECT COUNT(*)` queries on every incoming API call would exhaust connection pools and degrade primary database performance.

---

## Risks and Mitigations

| Risk | Impact | Mitigation Strategy |
| :--- | :--- | :--- |
| **Redis Outage / Unavailability** | High (Gateway blocks or fails all traffic) | Implement a fail-open circuit breaker: if Redis calls time out (>15ms), log an emergency warning and temporarily permit traffic to preserve availability. |
| **Thundering Herd Burst Exceeding Limits** | Medium (Micro-bursts over-saturate app servers) | Enforce tight Token Bucket capacity caps ($C = 2 \times R$) and return HTTP `429 Too Many Requests` with a `Retry-After` header. |
| **Doing Nothing** | Critical (Repeated outages & SLA breaches) | Continued unmitigated outages will cause customer churn and prevent launching paid API subscription tiers. |

---

## Open Questions
1. **Header Standardization**: Should we standardize rate limit headers on `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `Retry-After`, or adopt the emerging IETF Draft RateLimit headers?
2. **IP Fallback Throttling**: For unauthenticated public endpoints (e.g. signup), should we fall back to IP-based rate limiting, and what is the policy for shared corporate NAT gateways?
