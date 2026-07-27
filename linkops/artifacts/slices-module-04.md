# SkillSwap Vertical Slicing & Tracer Execution Plan

## 1. Vertical Slicing Strategy & Core Principles

- **Definition**: A vertical slice is a thin, complete end-to-end slice of functionality that traverses all system layers — from user-facing UI controls, through API routing/controllers, down to database DDL persistence models.
- **Why Vertical over Horizontal**: Horizontal layer-by-layer development (building all DB tables, then all APIs, then all UI screens) hides contract mismatches until late integration. Thin vertical slices prove end-to-end data flow, validate architectural assumptions, and deliver testable user value incrementally.

---

## 2. SkillSwap End-to-End Vertical Slices Breakdown

### Slice 1 (Tracer Bullet): Provider Discovery & Basic Booking Flow
- **Goal**: Validate end-to-end data flow from provider listing to learner booking creation.
- **UI Layer**: Basic HTML/Express rendering of provider profile card and slot selection button.
- **API Controller Layer**:
  - `GET /api/providers` (returns provider list with skill category and hourly rate).
  - `POST /api/bookings` (submits learner ID, provider ID, requested slot timestamp).
- **Database DDL Layer**:
  - `users` table (`id`, `email`, `role`).
  - `provider_profiles` table (`id`, `user_id`, `category`, `hourly_rate_cents`).
  - `bookings` table (`id`, `learner_id`, `provider_id`, `status`).
- **Acceptance Criteria**: A learner can view a provider profile and successfully create a booking record in the database.

### Slice 2: Payment Escrow & Commission Split Integration
- **Goal**: Process transaction authorization and record 15% platform commission splits.
- **UI Layer**: Learner checkout modal displaying total session fee and commission breakdown.
- **API Controller Layer**:
  - `POST /api/payments/checkout` (invokes `PaymentGatewayInterface` stub to authorize funds and record 15% platform split).
- **Database DDL Layer**:
  - `transactions` table (`id`, `booking_id`, `gross_amount_cents`, `platform_commission_cents`, `provider_payout_cents`, `status`).
- **Acceptance Criteria**: Booking status updates to `PAID` and transaction ledger accurately records 15% fee retention.

### Slice 3: Time Slot Concurrency & Atomic Double-Booking Prevention
- **Goal**: Prevent two learners from booking the exact same time slot simultaneously.
- **UI Layer**: Time slot calendar selector with real-time availability indicators.
- **API Controller Layer**:
  - `POST /api/bookings/lock` (enforces atomic SELECT FOR UPDATE / Redis lock on slot duration).
- **Database DDL Layer**:
  - `provider_availability` table (`id`, `provider_id`, `slot_start_time`, `slot_end_time`, `is_locked`).
- **Acceptance Criteria**: Concurrent POST requests to the same slot result in exactly one 201 Created and one 409 Conflict response.

### Slice 4: Minimal Provider Vetting & Status State Machine
- **Goal**: Enable admins to approve new provider profiles without blocking on full operations dashboard development.
- **UI Layer**: Minimal admin review panel listing pending provider applications with Approve/Reject actions.
- **API Controller Layer**:
  - `POST /api/admin/providers/:id/approve` (transitions account state from `pending_vetting` to `active`).
- **Database DDL Layer**:
  - Provider profile `status` enum field (`pending_vetting`, `active`, `rejected`).
- **Acceptance Criteria**: Approved provider profiles immediately become visible in `GET /api/providers` search queries.
