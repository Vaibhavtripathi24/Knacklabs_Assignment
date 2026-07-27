# SkillSwap Cross-Component Integration & Verification Plan

## 1. Cross-Component Contract Verification Matrix

| Flow ID | Source Component | Target Component | Contract Interface | Expected Side Effect / Assertions |
| :--- | :--- | :--- | :--- | :--- |
| **INT-01** | Search Controller (`src/routes/search.ts`) | Provider Profile DB (`provider_profiles`) | `GET /api/search?skill=Node.js` | Returns HTTP 200 with list of verified providers containing active slots. |
| **INT-02** | Booking Controller (`src/controllers/booking.ts`) | Slot Lock Service (`src/services/lock.ts`) | `POST /api/bookings/lock` | Atomically sets `is_locked: true` on `provider_availability` row (`SELECT FOR UPDATE`). |
| **INT-03** | Booking Controller (`src/controllers/booking.ts`) | Payment Interface (`src/interfaces/payment.ts`) | `PaymentGatewayInterface.processCharge()` | Returns `{ status: 'success', transactionId: "txn_mock_123" }` and creates `transactions` record. |
| **INT-04** | Payment Service (`src/services/mock-payment.ts`) | Event Emitter (`src/services/notifications.ts`) | `emit('booking:confirmed', eventPayload)` | Triggers email notification event for both learner and provider without blocking HTTP response. |

---

## 2. Automated Integration Test Suite Specification

```typescript
describe('SkillSwap E2E Integration Suite', () => {
  it('TEST-001: Completes end-to-end provider search to slot lock and payment stub', async () => {
    // 1. Search for available providers
    const searchRes = await request(app).get('/api/search?skill=TypeScript');
    expect(searchRes.status).toBe(200);
    const targetSlotId = searchRes.body.providers[0].availableSlots[0].id;

    // 2. Lock time slot atomically
    const lockRes = await request(app)
      .post('/api/bookings/lock')
      .send({ learnerId: 'usr_learner_123', slotId: targetSlotId });
    expect(lockRes.status).toBe(201);
    expect(lockRes.body.booking.status).toBe('PENDING_PAYMENT');

    // 3. Process mock escrow payment
    const payRes = await request(app)
      .post('/api/payments/charge')
      .send({ bookingId: lockRes.body.booking.id, amountCents: 5000 });
    expect(payRes.status).toBe(200);
    expect(payRes.body.transactionId).toMatch(/^txn_mock_/);
  });

  it('TEST-002: Enforces atomic row locking on concurrent slot bookings', async () => {
    const slotId = 'slot_concurrent_test';
    const [res1, res2] = await Promise.all([
      request(app).post('/api/bookings/lock').send({ learnerId: 'usr_1', slotId }),
      request(app).post('/api/bookings/lock').send({ learnerId: 'usr_2', slotId })
    ]);

    const statusCodes = [res1.status, res2.status].sort();
    expect(statusCodes).toEqual([201, 409]); // Exactly one succeeds (201), one conflicts (409)
  });
});
```

---

## 3. Contract Failure Diagnostics & Debugging Runbook

1. **Symptom: HTTP 500 on Slot Collision**:
   - *Cause*: Database lock timeout missing explicit exception handler.
   - *Fix*: Catch PostgreSQL `40P01` (deadlock) or `55P03` (lock_not_available) and translate strictly to HTTP 409 Conflict.
2. **Symptom: Missing Notification Event**:
   - *Cause*: Synchronous unhandled rejection in event listener killing process thread.
   - *Fix*: Wrap notification emitter in try/catch block and dispatch via background task worker.
