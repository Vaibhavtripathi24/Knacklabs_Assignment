# SkillSwap Dependency Map & Directed Acyclic Graph (DAG)

## 1. Work Item Breakdown (12 Buildable Work Items)

1. **WI-01: Core Auth & User Management** (User accounts, JWT auth, roles: learner/provider/admin)
2. **WI-02: Provider Profile & Service Taxonomy** (Categories, provider bios, hourly pricing, service DDL)
3. **WI-03: Provider Availability & Schedule Engine** (Weekly time slots, buffer rules, availability DDL)
4. **WI-04: Provider Vetting & Onboarding Admin Workflow** (Admin review, identity vetting, account status)
5. **WI-05: Instant Search & Category Filter Service** (Fast indexed search by category, pricing, city, <200ms P95)
6. **WI-06: Time Slot Concurrency & Booking Engine** (Atomic slot locking, double-booking prevention, booking state machine)
7. **WI-07: Payment & Commission Escrow Gateway** (Stripe/Payment gateway integration, 15% platform split)
8. **WI-08: Notification & Email Telemetry Service** (Booking confirmation emails, cancellation alerts)
9. **WI-09: Cancellation & Refund Engine** (Policy enforcement, cooling-off window, refund processing)
10. **WI-10: Review & Rating System** (Post-session ratings, star distribution, abuse flagging)
11. **WI-11: Dispute Resolution & Admin Escalations** (Dispute tickets, evidence collection, admin payout overrides)
12. **WI-12: Multi-City Analytics & Operations Dashboard** (City expansion telemetry, revenue reporting, conversion tracking)

---

## 2. Visual Dependency DAG (Mermaid Graph)

```mermaid
graph TD
    %% Node Definitions
    WI01["WI-01: Core Auth & Users"]
    WI02["WI-02: Provider Profiles & Taxonomy"]
    WI03["WI-03: Availability & Schedules"]
    WI04["WI-04: Provider Vetting Workflow"]
    WI05["WI-05: Instant Search & Filters"]
    WI06["WI-06: Slot Concurrency & Booking"]
    WI07["WI-07: Payment & Escrow Gateway"]
    WI08["WI-08: Notification Service"]
    WI09["WI-09: Cancellation & Refunds"]
    WI10["WI-10: Review & Rating System"]
    WI11["WI-11: Dispute Resolution"]
    WI12["WI-12: Multi-City Analytics"]

    %% Hard Dependencies (Solid Lines - Technical Blockers)
    WI01 ==>|Hard| WI02
    WI01 ==>|Hard| WI06
    WI02 ==>|Hard| WI03
    WI02 ==>|Hard| WI04
    WI02 ==>|Hard| WI05
    WI03 ==>|Hard| WI06
    WI06 ==>|Hard| WI07
    WI07 ==>|Hard| WI09

    %% Soft Dependencies (Dashed Lines - Stubbable Integrations)
    WI06 -.->|Soft| WI08
    WI06 -.->|Soft| WI10
    WI09 -.->|Soft| WI11
    WI07 -.->|Soft| WI12
```

---

## 3. Dependency Classifications & Structural Nodes

### Dependency Edge List (Hard vs Soft)

1. `WI-01 ==> WI-02` **(Hard)**: Provider profiles require user account identities in the database.
2. `WI-01 ==> WI-06` **(Hard)**: Bookings must attach a valid learner `user_id`.
3. `WI-02 ==> WI-03` **(Hard)**: Availability schedules attach to specific provider profile records.
4. `WI-02 ==> WI-04` **(Hard)**: Admin vetting requires provider profile descriptions and categories.
5. `WI-02 ==> WI-05` **(Hard)**: Search engine indexes structured provider profiles and category taxonomies.
6. `WI-03 ==> WI-06` **(Hard)**: Time slot booking requires provider availability schedules.
7. `WI-06 ==> WI-07` **(Hard)**: Payment gateway charges attach to validated, locked booking records.
8. `WI-07 ==> WI-09` **(Hard)**: Refunds require existing, captured payment gateway transactions.
9. `WI-06 -.-> WI-08` **(Soft)**: Booking flow can fire stubbed event emitters before full notification integration.
10. `WI-06 -.-> WI-10` **(Soft)**: Review submission requires completed booking IDs, stubbable in mock tests.
11. `WI-09 -.-> WI-11` **(Soft)**: Dispute escalation references cancellation records, testable via mocks.
12. `WI-07 -.-> WI-12` **(Soft)**: Analytics telemetry captures payment metrics asynchronously.

### Structural Graph Boundaries
- **Root Starting Points (0 Incoming Dependencies)**: `WI-01` (Core Auth & Users).
- **Terminating Endpoints (0 Outgoing Dependencies)**: `WI-08` (Notifications), `WI-10` (Reviews), `WI-11` (Disputes), `WI-12` (Analytics).

---

## 4. Critical Path & Double-Time Stress Test

### Critical Path Trace (7 Levels Deep)
1. **WI-01 (Core Auth)** [Est: 2 Days]
2. $\rightarrow$ **WI-02 (Provider Profiles)** [Est: 2 Days]
3. $\rightarrow$ **WI-03 (Availability Schedule Engine)** [Est: 3 Days]
4. $\rightarrow$ **WI-06 (Time Slot Concurrency & Booking)** [Est: 3 Days]
5. $\rightarrow$ **WI-07 (Payment & Escrow Gateway)** [Est: 3 Days]
6. $\rightarrow$ **WI-09 (Cancellation & Refund Engine)** [Est: 2 Days]
7. $\rightarrow$ **WI-11 (Dispute Resolution)** [Est: 2 Days]

- **Total Minimum Timeline Floor**: **17 Days** (7 sequential stages).

### Double-Time Stress Test Scenario
- **Scenario**: `WI-06 (Slot Concurrency & Booking)` takes 6 days instead of 3 days due to complex pessimistic lock edge cases.
- **Impact on Critical Path**: Pushes overall project delivery back by exactly 3 days.
- **Impact on Parallel Tracks**: `WI-05 (Instant Search)` and `WI-08 (Notifications)` are completely unaffected because they run on parallel non-critical tracks with slack time.

---

## 5. Circular Dependency Cycle Resolution (Node Splitting)

### Initial Cycle Detected
`Provider Vetting` $\rightarrow$ `Admin Dashboard` $\rightarrow$ `Provider Data` $\rightarrow$ `Provider Vetting`

### Resolution via Node Splitting
1. **Split Monolithic Admin Node**:
   - **WI-04a: Admin Review Tool (Minimal)** — Lightweight API endpoint / CLI command to toggle provider account status from `'pending_vetting'` to `'active'`.
   - **WI-12: Admin Operations Dashboard (Full)** — High-level analytics, multi-city conversion metrics, and dispute escalation tools.
2. **Decoupled Data Persistence**:
   - Provider registration (`WI-02`) creates provider records immediately in a `'pending_vetting'` state.
3. **New Acyclic Execution Flow**:
   `WI-02 (Provider Profiles: Pending)` $\rightarrow$ `WI-04a (Admin Review Tool Minimal)` $\rightarrow$ `WI-03 (Availability Engine)` $\rightarrow$ `WI-12 (Full Admin Dashboard)`.

### Result
- **Cycle Completely Eliminated**: Node graph is strictly acyclic (`Acyclic = True`).
- **Parallel Track Unlocked**: `WI-12 (Full Admin Dashboard)` moves off the critical path into parallel development.


