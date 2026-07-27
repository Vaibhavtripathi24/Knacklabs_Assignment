# SkillSwap Parallel Execution & Stream Coordination Plan

## 1. Multi-Stream Work Allocation Matrix

| Stream | Assigned Developer / AI Agent | Assigned Work Items | Filesystem Boundaries | Prerequisites |
| :--- | :--- | :--- | :--- | :--- |
| **Stream A (Critical Path)** | Lead Engineer / Agent 1 | `WI-01` Auth<br>`WI-02` Profiles DDL<br>`WI-03` Availability<br>`WI-06` Booking Concurrency | `src/models/user.ts`<br>`src/models/profile.ts`<br>`src/controllers/booking.ts` | Root starting node (`WI-01`) |
| **Stream B (Search & Discovery)** | Frontend/Fullstack / Agent 2 | `WI-05` Instant Search<br>`WI-12` Multi-City Analytics | `src/services/search.ts`<br>`src/routes/search.ts`<br>`src/services/analytics.ts` | Depends on `WI-02` Profile DDL contract |
| **Stream C (Auxiliary Services)** | Integration Specialist / Agent 3 | `WI-07a` Payment Interface Stub<br>`WI-08` Notifications<br>`WI-10` Reviews | `src/interfaces/payment.ts`<br>`src/services/notifications.ts`<br>`src/models/review.ts` | Depends on `WI-01` Auth contract |

---

## 2. Interface Contracts & Strict File Isolation

To prevent branch merge conflicts and file contention across parallel streams:
- **Stream A File Boundaries**: Modifies core data models and transactional booking controllers (`src/controllers/booking.ts`, `src/models/user.ts`).
- **Stream B File Boundaries**: Modifies read-only search indices and aggregation routes (`src/services/search.ts`, `src/routes/search.ts`).
- **Stream C File Boundaries**: Modifies asynchronous event emitters and stubbed interfaces (`src/interfaces/payment.ts`, `src/services/notifications.ts`).
- **Forbidden Shared File Edits**: Streams B & C must NOT edit `src/models/user.ts` directly; they import TypeScript DTO interfaces defined in `Stream A`.

---

## 3. Synchronization & Integration Checkpoints

### Checkpoint 1: Foundation Baseline (End of Day 2)
- **Action**: Stream A completes `WI-01` (Auth) and `WI-02` (Profiles DDL) and tags `release/v0.1-foundation`.
- **Sync Event**: Streams B and C rebase their branches onto `release/v0.1-foundation` to consume stable user and provider DTO schemas.

### Checkpoint 2: Parallel Stream Execution (Days 3 to 6)
- **Action**: Stream A builds `WI-06` (Booking Concurrency), Stream B builds `WI-05` (Search), Stream C builds `WI-07a` (Payment Stub) and `WI-08` (Notifications) in isolated git branches (`feature/stream-a`, `feature/stream-b`, `feature/stream-c`).

### Checkpoint 3: Integration Verification & Merge (End of Day 7)
- **Action**: Run automated integration test suite validating end-to-end flow:
  1. Stream B search query finds provider.
  2. Stream A locks time slot and creates booking.
  3. Stream C processes stubbed payment and fires notification event.
- **Acceptance Rule**: Zero broken contract interfaces, zero branch merge conflicts.
