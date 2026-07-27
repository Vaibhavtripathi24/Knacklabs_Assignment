# SkillSwap Task Specifications & Execution Tickets

## 1. Task Specification Standard & Quality Criteria

A task specification is "good enough" for a developer or AI agent to pick up when it includes:
1. **Context & Objective**: Why this task exists and what business/technical goal it achieves.
2. **Explicit Input & Prerequisite Contracts**: Required upstream schemas or files that must exist prior to execution.
3. **Target Files to Modify/Create**: Explicit filesystem paths (e.g. `src/controllers/booking.ts`).
4. **Interface Contracts**: Precise TypeScript types or SQL DDL statements defining API request/response structures and database schemas.
5. **Given / When / Then Acceptance Criteria**: Verifiable test scenarios with concrete input values and expected HTTP status codes or database side effects.
6. **Negative Constraints**: Explicit boundaries on what NOT to do (e.g. *"Do not import Stripe SDK directly; use PaymentGatewayInterface"*).

---

## 2. Execution Tickets

### TICKET-01: Core User Auth & User Schema DDL
- **Ticket ID**: `TSK-001`
- **Component**: User Management & Auth
- **Target Files**:
  - `src/models/user.ts` `[NEW]`
  - `src/routes/auth.ts` `[NEW]`
- **Interface Contract**:
  ```typescript
  interface UserRegisterDTO {
    email: string;
    role: 'learner' | 'provider' | 'admin';
  }
  interface UserResponseDTO {
    id: string;
    email: string;
    role: 'learner' | 'provider' | 'admin';
    createdAt: string;
  }
  ```
- **Acceptance Criteria (Given / When / Then)**:
  - **Given** valid registration parameters (`email: "learner@example.com"`, `role: "learner"`), **When** `POST /api/auth/register` is invoked, **Then** return HTTP 201 Created with a generated `id` and record inserted in `users` table.
  - **Given** duplicate registration email, **When** `POST /api/auth/register` is invoked, **Then** return HTTP 409 Conflict with JSON body `{ error: "Email already registered" }`.
- **Negative Constraints**: Do not store plaintext passwords; do not expose internal password hash in API response DTOs.

---

### TICKET-02: Provider Availability Schedule Engine
- **Ticket ID**: `TSK-002`
- **Component**: Provider Scheduling
- **Target Files**:
  - `src/models/slot.ts` `[NEW]`
  - `src/routes/availability.ts` `[NEW]`
- **Interface Contract**:
  ```typescript
  interface CreateSlotDTO {
    providerId: string;
    slotStartTime: string; // ISO 8601 UTC
    slotEndTime: string;   // ISO 8601 UTC
  }
  ```
- **Acceptance Criteria (Given / When / Then)**:
  - **Given** an active provider ID, **When** `POST /api/availability/slots` is called with ISO timestamps, **Then** return HTTP 201 Created and persist record in `provider_availability` table with `is_locked: false`.
  - **Given** an invalid slot start time after end time, **When** `POST /api/availability/slots` is called, **Then** return HTTP 400 Bad Request.
- **Negative Constraints**: Do not allow slot durations shorter than 15 minutes or longer than 4 hours.

---

### TICKET-03: Atomic Time Slot Concurrency & Booking Controller
- **Ticket ID**: `TSK-003`
- **Component**: Booking Engine
- **Target Files**:
  - `src/controllers/booking.ts` `[NEW]`
  - `src/services/lock.ts` `[NEW]`
- **Interface Contract**:
  ```typescript
  interface CreateBookingDTO {
    learnerId: string;
    slotId: string;
  }
  ```
- **Acceptance Criteria (Given / When / Then)**:
  - **Given** an unbooked slot ID, **When** `POST /api/bookings/lock` is called, **Then** atomically lock slot row (`is_locked: true`), create booking record (`status: "PENDING_PAYMENT"`), and return HTTP 201 Created.
  - **Given** two concurrent requests for the exact same slot ID at the same millisecond, **When** executed simultaneously, **Then** exactly one receives HTTP 201 Created and the other receives HTTP 409 Conflict.
- **Negative Constraints**: Do not use non-atomic read-then-write checks; use PostgreSQL `SELECT FOR UPDATE` or Redis `SETNX`.

---

### TICKET-04: Payment Gateway Interface & Mock Escrow Service
- **Ticket ID**: `TSK-004`
- **Component**: Payment Processing
- **Target Files**:
  - `src/interfaces/payment.ts` `[NEW]`
  - `src/services/mock-payment.ts` `[NEW]`
- **Interface Contract**:
  ```typescript
  export interface PaymentGatewayInterface {
    processCharge(params: {
      bookingId: string;
      amountCents: number;
    }): Promise<{ status: 'success' | 'failed'; transactionId: string }>;
  }
  ```
- **Acceptance Criteria (Given / When / Then)**:
  - **Given** valid `bookingId` and `amountCents: 10000`, **When** `mockPaymentService.processCharge()` is executed, **Then** return `{ status: 'success', transactionId: "txn_mock_123" }` and calculate 15% platform fee (`1500` cents).
- **Negative Constraints**: Do not import or execute live Stripe SDK calls until merchant account onboarding is complete (`WI-07b`).
