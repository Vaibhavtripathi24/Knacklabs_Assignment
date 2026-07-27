# Incident Postmortem: Silent Order Persistence Failure (v2.14 Release)

## 1. Summary
On November 14, 2026, between 14:00 UTC and 15:34 UTC (a total duration of 94 minutes), the OrderProcessor service silently failed to persist customer orders to the database following the deployment of release v2.14. Although the service returned `HTTP 200 OK` success responses to API clients, 1,400 incoming transactions were dropped without creating order records or downstream fulfillment actions. The incident affected 100% of incoming checkout attempts during the 94-minute window until a manual rollback to v2.13 restored normal functionality. All 1,400 dropped transactions were subsequently identified via payment processor logs, manually reprocessed, and confirmed by 16:02 UTC. Total service downtime was zero from an HTTP availability perspective, but data persistence availability was impaired for 94 minutes.

---

## 2. Timeline & Five-Whys Analysis

### Chronological Timeline
- **14:00 UTC**: Release v2.14 of OrderProcessor is deployed to production.
- **14:23 UTC**: Customer support receives the first user reports of missing order confirmations; an agent posts a notice in `#cs-escalations`.
- **14:38 UTC**: A second influx of support tickets indicates a widespread issue. The on-call engineer initiates active investigation.
- **14:42 UTC**: On-call engineer checks primary monitoring dashboards. HTTP status codes (100% `200 OK`), request latency, CPU, and memory metrics display healthy baselines. No alerts are active.
- **14:55 UTC**: Direct query of the production order database reveals zero new order records written since 14:00 UTC, confirming a silent persistence failure.
- **15:02 UTC**: On-call engineer correlates the failure onset with the 14:00 UTC v2.14 release and triggers automated rollback.
- **15:08 UTC**: Automated rollback script fails due to an outdated deployment artifact path introduced during an infrastructure migration 4 months prior.
- **15:15 UTC**: Incident is escalated to the platform engineering team for manual rollback intervention.
- **15:34 UTC**: Platform engineering completes manual rollback to v2.13. Database order writes resume immediately.
- **15:45 UTC**: Automated reconciliation script begins reprocessing the 1,400 unpersisted transactions extracted from payment processor logs.
- **16:02 UTC**: All 1,400 orders are fully reconciled, database records created, and confirmation emails delivered. Incident officially closed.

### Five-Whys Root Cause Analysis
1. **Why were 1,400 orders charged but not recorded in the system?**
   *Because OrderProcessor v2.14 caught missing configuration errors internally and returned HTTP 200 OK responses to clients without writing order records to the database.*
2. **Why did OrderProcessor catch missing configuration errors without failing fast or erroring?**
   *Because a broad try/except block in the order creation handler caught schema validation errors, logged them at DEBUG level, and allowed execution to return a success status code.*
3. **Why was the `warehouse_routing` configuration field missing in production v2.14?**
   *Because release v2.14 deprecated the configuration field without updating service validation contracts or verifying production schema compatibility.*
4. **Why was this configuration mismatch not detected during pre-release testing in staging?**
   *Because the staging environment maintained a divergent configuration schema that never contained the `warehouse_routing` key, allowing tests to pass false-positively.*
5. **Why was the failure undetected by automated systems for 38 minutes after release?**
   *Because synthetic health checks and monitoring metrics evaluated only HTTP status codes and infrastructure health, lacking synthetic business transaction monitoring or zero-throughput alerting.*

---

## 3. Root Cause(s)
The root cause of this incident was an improper error-handling contract within the application runtime combined with structural schema divergence between environments:
1. **Silent Exception Swallowing**: The OrderProcessor application contained a catch-all exception handler that intercepted missing configuration and schema parsing exceptions, logging them strictly at `DEBUG` severity level while returning an `HTTP 200 OK` response to the client. This design masked runtime execution failures as successful transactions and prevented HTTP-level health checks from detecting service degradation.
2. **Environment Schema Drift**: Staging and production environment configurations were un-synchronized. Staging lacked validation parity for production configuration keys, preventing automated integration tests from catching missing config schema dependencies prior to deployment.

---

## 4. Contributing Factors
- **Lax Monitoring Boundaries**: Monitoring and alerting relied exclusively on HTTP status codes (`200 OK`) and infrastructure utilization (CPU/memory/latency). The system lacked application-level throughput alerts (e.g., zero database writes per minute) or synthetic end-to-end checkout checks.
- **Untested Emergency Rollback Automation**: Automated rollback procedures had not been validated following an infrastructure migration four months prior. The rollback script referenced obsolete artifact repositories, causing a 26-minute delay while escalating to manual platform intervention.
- **Ambiguous Support Escalation Protocols**: Initial customer support reports at 14:23 UTC were treated as transient email notification delays rather than potential core transactional failures, delaying technical investigation by 15 minutes.

---

## 5. Action Items

| Item | Description | Owner | Deadline | Definition of Done |
| :--- | :--- | :--- | :--- | :--- |
| **ACTION-01** | Refactor OrderProcessor error handling to fail-fast on schema/config validation errors, returning HTTP 500 and raising CRITICAL log alerts. | Core Backend Team Lead | 2026-11-21 (1 week) | Unit and integration tests verify HTTP 500 error code on invalid config with error emitted at ERROR severity. |
| **ACTION-02** | Implement an automated alerting rule for database write throughput dropping to zero for >3 minutes. | Observability Team Lead | 2026-11-21 (1 week) | Alert fires in test environment when order creation rate drops to 0 for 180 seconds. |
| **ACTION-03** | Automate environment configuration schema synchronization between staging and production. | DevOps / Platform Team Lead | 2026-11-28 (2 weeks) | CI/CD pipeline validates staging/prod config schema parity on every pull request. |
| **ACTION-04** | Fix and automate weekly verification of automated service rollback scripts across all production services. | Platform Infrastructure Lead | 2026-11-28 (2 weeks) | Automated synthetic rollback test passes cleanly in staging and deployment pipelines. |
| **ACTION-05** | Update customer support escalation runbook with mandatory verification steps for order creation metrics upon customer checkout complaints. | Support Operations Lead | 2026-12-05 (3 weeks) | Runbook published and trained across support team with explicit dashboard triage links. |

---

## 6. Lessons Learned

### What Went Well
- Database state remained clean and uncorrupted, simplifying post-incident recovery.
- Payment processor logs provided complete audit trails, allowing 100% of affected customer transactions (1,400/1,400) to be fully reconciled without loss of customer funds or data.
- Cross-team collaboration between on-call engineering and platform teams quickly resolved the rollback once manual escalation occurred.

### What Surprised Us
- Application services can report 100% uptime and nominal latency on standard APM dashboards while silently failing 100% of business-critical persistence operations.
- Infrastructure migrations can silently break deployment/rollback tools if operational scripts are not included in automated integration test suites.

### What We Would Do Differently
- If a similar issue occurred tomorrow, the on-call engineer would immediately inspect database insert rates and payment gateway webhook traffic upon receiving the first customer report, rather than relying solely on HTTP APM metrics.
