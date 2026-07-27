# SkillSwap Mid-Build Adaptation & Scope Change Plan

## 1. Scope Change Overview: "Company Accounts" Requirement

During active sprint build, a priority business requirement was introduced: **Meridian Corp needs Company Accounts** so corporate managers can book skill sessions on behalf of employees and pool billing under a central organization entity.

---

## 2. Impact Analysis on Existing DAG & Vertical Slices

| Work Item / Component | Original Scope | Adapted Scope for Company Accounts | Blast Radius & Conflict Risk |
| :--- | :--- | :--- | :--- |
| **`WI-01` Auth & User Schema** | Individual accounts (`learner`, `provider`) | Add additive `organization_id UUID NULL` foreign key to `users` | **Low Risk** (Additive column; existing queries remain backward compatible) |
| **`WI-02b` Company DDL `[NEW]`** | N/A (Does not exist) | Create new `organizations` table (`id`, `name`, `credit_balance_cents`) | **Zero Risk** (Isolated new table; no existing table mutation) |
| **`WI-06` Booking Engine** | Direct learner-to-provider booking | Add optional `company_billing_id UUID NULL` to `bookings` | **Low Risk** (Non-breaking additive change to booking payload) |
| **`WI-07a` Payment Interface** | Individual card charges | Add `OrganizationBillingAdapter` implementation of `PaymentGatewayInterface` | **Zero Risk** (Implements existing contract interface) |

---

## 3. Additive Schema Evolution & Backward Compatibility Rules

To adapt without breaking active parallel streams or invalidating existing code:
1. **Non-Breaking Migrations**: Use `ALTER TABLE users ADD COLUMN organization_id UUID NULL REFERENCES organizations(id);`. Default remains `NULL` for individual users.
2. **Interface Contract Preserved**:
   ```typescript
   export interface UserDTO {
     id: string;
     email: string;
     role: 'learner' | 'provider' | 'admin';
     organizationId?: string | null; // Optional additive property
   }
   ```
3. **Stream Isolation**: Company account invoicing logic (`WI-07c`) is assigned as a soft-dependency branch on `Stream C`, keeping `Stream A` (Critical Path booking concurrency) unaffected.

---

## 4. Revised DAG Execution Plan

```mermaid
graph TD
    WI01[WI-01: Auth Base] --> WI02[WI-02: Profiles DDL]
    WI02 --> WI02b[WI-02b: Organizations DDL]
    WI02 --> WI03[WI-03: Availability Engine]
    WI02b --> WI06[WI-06: Booking Concurrency with Corporate Option]
    WI01 --> WI07a[WI-07a: Payment Interface Stub]
    WI07a --> WI07c[WI-07c: Corporate Invoicing Adapter]
```

### Key Takeaway:
Mid-build adaptation succeeds by making schema modifications **purely additive** and delegating new scope to non-blocking side streams without invalidating previously verified interface contracts.
