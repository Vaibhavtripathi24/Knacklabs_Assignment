# SkillSwap Categorized Requirements Matrix

## 1. Learner Requirements Matrix

| ID | Requirement Statement | Type | Stakeholder | Source | Confidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-L01** | Learners can browse and search service providers by category taxonomy. | Functional | Learner | Para 1 (Explicit) | High |
| **REQ-L02** | Learners can view provider profile pages displaying average star ratings and reviews. | Functional | Learner | Para 1 (Explicit) | High |
| **REQ-L03** | Learners can select available provider time slots and process payments via platform checkout. | Functional | Learner | Para 1 (Explicit) | High |
| **REQ-L04** | Learners receive automated booking confirmation emails with session details upon successful payment. | Functional | Learner | Para 1 (Explicit) | High |
| **REQ-L05** | Learners can cancel existing bookings subject to the provider's defined cancellation policy. | Functional | Learner | Para 1 (Explicit) | High |
| **REQ-L06** | Search results must return and render in under 200ms P95 latency to feel instant. | Quality Attribute | Learner | Para 1 (Implicit) | Medium |

## 2. Provider Requirements Matrix

| ID | Requirement Statement | Type | Stakeholder | Source | Confidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-P01** | Providers can configure custom weekly availability schedules, session durations, and hourly pricing. | Functional | Provider | Para 2 (Explicit) | High |
| **REQ-P02** | Providers can publish rich text service descriptions and list offered skill categories. | Functional | Provider | Para 2 (Explicit) | High |
| **REQ-P03** | Providers have access to a dashboard displaying upcoming bookings, historical earnings, and learner reviews. | Functional | Provider | Para 2 (Explicit) | High |
| **REQ-P04** | Providers can report and flag learners for no-shows or policy violations. | Functional | Provider | Para 2 (Explicit) | High |
| **REQ-P05** | New provider accounts must undergo manual or automated admin vetting prior to public profile activation. | Functional | Provider | Para 2 (Explicit) | High |

## 3. Platform & Ops Requirements Matrix

| ID | Requirement Statement | Type | Stakeholder | Source | Confidence |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **REQ-SYS01** | Platform automatically retains a 15% commission fee on all completed booking transactions. | Constraint | Platform/Ops | Para 2 (Explicit) | High |
| **REQ-SYS02** | Admins can manage dispute resolution workflows and process full/partial refunds when escalated. | Functional | Platform/Ops | Para 3 (Explicit) | High |
| **REQ-SYS03** | Platform must emit telemetry and analytics events for booking conversion, revenue, and user engagement. | Quality Attribute | Platform/Ops | Para 3 (Explicit) | High |
| **REQ-SYS04** | System architecture must support multi-city expansion across 5 distinct geographic regions without major refactoring. | Constraint | Platform/Ops | Para 3 (Explicit) | High |
| **REQ-SYS05** | Concurrent checkout attempts on the exact same time slot must prevent double-booking via atomic database locking. | Quality Attribute | Platform/Ops | Para 1 (Implicit) | Medium |

---

## 4. Ambiguities & Open Questions for Product Manager

### Question 1: Time Slot Hold & Double-Booking Lock Duration
> *"When a learner clicks 'Book Now' and initiates payment checkout, how long is the time slot held in a pending state before being released back to the public pool if payment is abandoned?"*
- **Impact**: Determines whether we implement Redis TTL reservation keys vs database row locks during checkout.

### Question 2: Cancellation Policy Rules & Automated Refund Schedule
> *"Does the system enforce structured cancellation tiers (e.g., 100% refund 24h prior, 50% within 24h, 0% same-day), or can providers enter arbitrary free-text policies that require manual support intervention?"*
- **Impact**: Impacts payment gateway integration (holding funds in escrow vs immediate capture and refund processing).

### Question 3: Multi-City Expansion & Timezone Handling
> *"When expanding across 5 cities, are time slots stored and displayed in UTC with user-local timezone conversion, or are schedules locked to the provider's local city timezone?"*
- **Impact**: Defines database DDL timestamp types (`TIMESTAMPTZ` vs local `TIMESTAMP`) and frontend date-picker logic.

### Question 4: Quantified Performance SLA for "Instant Search"
> *"Does 'feel instant' translate to a P95 API response latency target under 200ms for elastic/database search queries under peak concurrent load?"*
- **Impact**: Determines search architecture (PostgreSQL `ILIKE` / Full-Text Search vs dedicated Redis / Elasticsearch cluster).

### Question 5: Provider Vetting Workflow & Rejection Handling
> *"Does 'provider vetting' entail automated identity verification (ID/license upload) or manual admin approval, and what is the re-application flow for rejected accounts?"*
- **Impact**: Scopes admin dashboard features and automated email notification flows for provider onboarding.

---

## 5. Cancellation Contradiction Resolution Proposals [STATUS: BLOCKED - Awaiting PM Decision]

### Contradiction Summary
- **Original Requirement**: Providers set custom cancellation policies.
- **Clarified Requirement**: Universal 24-hour full refund rule.

### Option 1: Universal Platform Policy (Consistency-First)
- **Rule**: All cancellations made $\ge$24 hours before the session receive a 100% refund. Cancellations within 24 hours receive 0%.
- **Tradeoffs**: Simplifies UI/UX and automated Stripe refund calculations, but eliminates provider pricing autonomy.
- **Impacted Requirements**: `REQ-L05`, `REQ-P01`, `REQ-SYS02`.

### Option 2: Provider Structured Tiers with Platform Safety Floor (Autonomy-First)
- **Rule**: Providers select one of 3 structured policy templates (`Flexible`: 100% up to 24h; `Moderate`: 100% up to 48h / 50% up to 24h; `Strict`: 100% up to 72h). A mandatory 2-hour platform "cooling off" window applies to all new bookings.
- **Tradeoffs**: Preserves provider pricing autonomy and accommodates different service types, but increases database DDL schema and frontend UI complexity.
- **Impacted Requirements**: `REQ-P01`, `REQ-L05`, `REQ-SYS01`, `REQ-SYS02`.


