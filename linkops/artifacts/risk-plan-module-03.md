# SkillSwap Risk-First Execution Plan & Annotations

## 1. Work Item Risk Annotations (4-Category Taxonomy)

| Work Item ID & Title | Risk Score (1-5) | Risk Taxonomy Classification | Risk Justification |
| :--- | :---: | :--- | :--- |
| **WI-01: Core Auth & User Management** | 1 | **Dependency** | Low technical uncertainty, but foundational to all user roles. |
| **WI-02: Provider Profiles & Taxonomy** | 2 | **Dependency** | Standard CRUD model; foundational for search and availability. |
| **WI-03: Provider Availability Engine** | 3 | **Novelty** | Moderate complexity in recurring schedule & buffer rule calculation. |
| **WI-04a: Admin Review Tool (Minimal)** | 1 | **None** | Minimal status toggle endpoint (`pending_vetting` -> `active`). |
| **WI-05: Instant Search & Filters** | 3 | **Scale** | Requires P95 <200ms query performance across categories & cities. |
| **WI-06: Slot Concurrency & Booking** | 4 | **Novelty / Integration** | Concurrency race conditions (double-booking prevention via atomic locks). |
| **WI-07: Payment & Escrow Gateway** | 5 | **Integration** | Highest risk: Stripe API split (15% commission), webhooks, refunds. |
| **WI-08: Notification Service** | 1 | **None** | Asynchronous email/SMS notifications; stubbable in early builds. |
| **WI-09: Cancellation & Refund Engine** | 3 | **Integration** | Stripe refund webhook triggers & cooling-off policy enforcement. |
| **WI-10: Review & Rating System** | 1 | **None** | Standard post-session rating submission and score calculation. |
| **WI-11: Dispute Resolution Workflow** | 2 | **Novelty** | Multi-state ticket escalation workflow for admins. |
| **WI-12: Multi-City Analytics Dashboard** | 3 | **Scale** | Multi-tenant city isolation & heavy aggregation queries. |

### Top 3 Highest-Risk Technical Items
1. **WI-07: Payment & Escrow Gateway (Score: 5 | Integration)** — External third-party API dependency, complex automated 15% commission payouts, and webhook failure modes.
2. **WI-06: Slot Concurrency & Booking Engine (Score: 4 | Novelty/Integration)** — High concurrency risk (preventing two users from locking the exact same slot at the same millisecond).
3. **WI-05 / WI-12: Instant Search & Multi-City Scale (Score: 3 | Scale)** — Query latency SLA (<200ms P95) and multi-city data model isolation.

---

## 2. Reordered Risk-First Build Plan (1 to 12)

Respecting DAG hard dependencies while front-loading risk retirement:

1. **WI-01: Core Auth & Users** `[Risk: 1 | Dependency]`
   - *Justification*: Unblocks all user identity claims. Required by DAG root.
2. **WI-02: Provider Profiles & Taxonomy** `[Risk: 2 | Dependency]`
   - *Justification*: Creates provider data entity (`pending_vetting` state). Unblocks availability and search.
3. **WI-04a: Admin Review Tool (Minimal)** `[Risk: 1 | None]`
   - *Justification*: Lightweight approval toggle unblocking active provider scheduling.
4. **WI-03: Provider Availability Engine** `[Risk: 3 | Novelty]`
   - *Justification*: Sets up time slot schedules required before booking concurrency tests can begin.
5. **WI-07 (SPIKE FIRST): Payment & Escrow Gateway** `[Risk: 5 | Integration]`
   - *Justification*: **HIGHEST RISK ITEM.** Immediately execute a 2-hour throwaway spike on Stripe test API to verify 15% commission splits and webhook reliability before proceeding.
6. **WI-06: Time Slot Concurrency & Booking Engine** `[Risk: 4 | Novelty/Integration]`
   - *Justification*: **SECOND HIGHEST RISK ITEM.** Built immediately after availability (WI-03) and payment spike (WI-07) to test atomic database locking.
7. **WI-09: Cancellation & Refund Engine** `[Risk: 3 | Integration]`
   - *Justification*: Retired right after booking & payments to validate Stripe refund API integrations.
8. **WI-05: Instant Search & Category Filters** `[Risk: 3 | Scale]`
   - *Justification*: Retired mid-build to validate <200ms P95 query performance on provider datasets.
9. **WI-08: Notification & Email Telemetry** `[Risk: 1 | None]`
   - *Justification*: Soft dependency; wired asynchronously after core booking flow is verified.
10. **WI-10: Review & Rating System** `[Risk: 1 | None]`
    - *Justification*: Low-risk CRUD feature built on completed bookings.
11. **WI-11: Dispute Resolution Workflow** `[Risk: 2 | Novelty]`
    - *Justification*: Admin escalation logic for edge-case cancellations.
12. **WI-12: Multi-City Analytics Dashboard** `[Risk: 3 | Scale]`
    - *Justification*: Off-critical-path operations dashboard built after payment telemetry exists.

---

## 3. Timeboxed Spike Specification (WI-07 Payment Gateway)

- **Target Question**: Can the payment provider API process 15% platform fee deductions and emit reliable webhook events for refund triggers?
- **Timebox Limit**: 2 Hours.
- **Success Criteria**: A throwaway script executes a test charge, calculates the 15% split, and receives a successful webhook event.

---

## 4. Non-Technical Business Blocker Mitigation & Stubbed Plan

### Business Blocker Context
- **Blocker**: Client lacks a registered business entity and active Stripe merchant account. Real money movement is legally blocked.
- **Strategy**: Decouple payment gateway execution via an explicit `PaymentGatewayInterface`. Split `WI-07` into `WI-07a` (Interface + Mock Stub) and `WI-07b` (Live Stripe Integration).

### Payment Interface Contract Specification (`WI-07a`)
```typescript
interface PaymentGatewayInterface {
  processCharge(params: {
    bookingId: string;
    amountCents: number;
    paymentMethodToken: string;
  }): Promise<{ status: 'success' | 'failed'; transactionId: string }>;
}
```

### PM Escalation Communication
> *"Live payment processing is currently blocked as the client has not yet established a Stripe merchant account. We have created a `PaymentGatewayInterface` with a mock stub so booking concurrency (`WI-06`) and search (`WI-05`) engineering continue without delay; please provide an estimated ETA for merchant account approval."*

### Revised Build Order (Post-Blocker Pivot)
1. **WI-01: Core Auth & Users** `[Risk: 1 | Dependency]`
2. **WI-02: Provider Profiles & Taxonomy** `[Risk: 2 | Dependency]`
3. **WI-04a: Admin Review Tool (Minimal)** `[Risk: 1 | None]`
4. **WI-03: Provider Availability Engine** `[Risk: 3 | Novelty]`
5. **WI-07a: Payment Interface Contract & Mock Stub** `[Risk: 1 | Stubbed]` — Unblocks booking flow immediately.
6. **WI-06: Slot Concurrency & Booking Engine** `[Risk: 4 | Novelty]` — **Elevated to Top Priority**.
7. **WI-05: Instant Search & Category Filters** `[Risk: 3 | Scale]` — Elevated; tested under load.
8. **WI-09: Cancellation & Refund Engine (Mocked)** `[Risk: 2 | Novelty]`
9. **WI-08: Notification Service** `[Risk: 1 | None]`
10. **WI-10: Review & Rating System** `[Risk: 1 | None]`
11. **WI-11: Dispute Resolution Workflow** `[Risk: 2 | Novelty]`
12. **WI-07b: Live Stripe API Integration** `[STATUS: BLOCKED - Awaiting Client Merchant Account]`

