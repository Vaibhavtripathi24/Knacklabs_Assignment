# Production Readiness Capstone Specification

## 1. System Health & Observability Architecture

```mermaid
graph TD
    Client[Production Traffic] --> Router[ALB / Traffic Router]
    Router --> GreenEnvironment[Green Environment (New Version)]
    Router -. Rollback Path .-> BlueEnvironment[Blue Environment (Active Stable)]

    GreenEnvironment --> HealthProbe[Liveness & Readiness Probes]
    HealthProbe -- /health --> Prometheus[Prometheus Metrics Collection]
    
    GreenEnvironment --> CircuitBreaker[Opossum Circuit Breaker]
    CircuitBreaker -- Error Rate > 50% --> Trip[Trip HALF-OPEN & Fallback]
```

---

## 2. Blue-Green Zero-Downtime Deployment & Automated Rollback Script (`deploy.sh`)

```bash
#!/bin/bash
set -eo pipefail

echo "[DEPLOY] Starting Blue-Green Deployment Cutover..."
GREEN_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" http://green-service:3000/ready || true)

if [ "$GREEN_HEALTH" -eq 200 ]; then
    echo "[DEPLOY SUCCESS] Green environment passed health checks. Cutover traffic to Green."
    nginx -s reload -c /etc/nginx/conf.d/green.conf
else
    echo "[DEPLOY FAILURE] Green health check returned HTTP $GREEN_HEALTH. Initiating automated rollback!"
    nginx -s reload -c /etc/nginx/conf.d/blue.conf
    exit 1
fi
```

---

## 3. Production Verification & SLA Standards

1. **Liveness & Readiness Checks**: Deep checks validating DB read/write connectivity and Redis cache ping before serving traffic.
2. **Prometheus RED Metrics**: Total Requests, Error Rate, and Latency Histograms exposed at `/metrics`.
3. **Structured Pino Logging**: Machine-readable JSON logs with `correlationId` tracking across distributed calls.
