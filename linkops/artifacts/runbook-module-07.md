# Production Incident Runbook (Module 07)

## 1. High Error Rate Triage Checklist (`myservice-prod`)

> **ALERT**: HTTP 5xx Error Rate > 5% for 3 consecutive 1-minute intervals.

- [ ] **Step 1: Check Active Telemetry & Health Endpoints**
  ```bash
  curl -s http://localhost:3000/health | jq .
  ```
  Verify `status: "ok"` and database dependency connectivity.

- [ ] **Step 2: Inspect Correlation Logs**
  ```bash
  docker logs --tail 200 myservice-prod | grep '"level":50' | jq .
  ```
  Extract `correlationId` and stack trace from recent error logs.

- [ ] **Step 3: Evaluate Downstream Database Pool**
  ```bash
  curl -s http://localhost:3000/metrics | grep nodejs_active_db_connections
  ```
  If active connections equal `max_connections` limit (100/100), proceed to connection pool reset.

---

## 2. Database Connection Pool Exhaustion Incident Protocol

- [ ] **Step 1: Graceful Worker Drain**
  ```bash
  docker exec myservice-prod kill -SIGTERM 1
  ```

- [ ] **Step 2: Restart Service Container**
  ```bash
  docker restart myservice-prod
  ```
  *CRITICAL WARNING*: Use `docker restart`, NEVER `docker rm`, to preserve persistent container storage and volume mounts.

- [ ] **Step 3: Post-Restart Verification**
  ```bash
  curl -s -i http://localhost:3000/ready
  ```
  Ensure HTTP status `200 OK` is returned before marking incident RESOLVED.
