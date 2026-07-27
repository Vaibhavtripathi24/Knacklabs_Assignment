# Team Collaboration Task Tree & Prompt Plan

## 1. Task Tree Overview (8 Atomic Tasks)

### Task 01: Create Teams Table DDL & Database Migration
- **Context Needed**: `src/db.ts` (existing `links` and `analytics` table patterns)
- **Expected Output**: DDL addition in `src/db.ts` creating `teams` table (`id`, `name`, `owner_id`, `created_at`, `updated_at`).
- **Acceptance Criteria**: Database initialization creates `teams` table; inserting a valid team succeeds, missing `name` fails.
- **Dependencies**: None (Root task).

### Task 02: Implement Team Creation & Retrieval API
- **Context Needed**: `src/routes/links.ts`, `src/db.ts`, `src/logger.ts`
- **Expected Output**: `src/routes/teams.ts` with `POST /api/teams` and `GET /api/teams`.
- **Acceptance Criteria**: `POST /api/teams` returns 201 with team object; invalid input returns 400.
- **Dependencies**: Task 01.

### Task 03: Create Team Memberships & RBAC Schema
- **Context Needed**: `src/db.ts`, Task 01 DDL
- **Expected Output**: DDL addition in `src/db.ts` creating `team_memberships` (`id`, `team_id`, `user_id`, `role`: `'owner'|'admin'|'member'|'viewer'`, `created_at`).
- **Acceptance Criteria**: Unique constraint on `(team_id, user_id)` prevents duplicate memberships.
- **Dependencies**: Task 01.

### Task 04: Implement RBAC Permission Middleware
- **Context Needed**: `src/app.ts`, `src/routes/teams.ts`, Task 03 DDL
- **Expected Output**: `src/middleware/rbac.ts` providing `requireTeamRole(allowedRoles)`.
- **Acceptance Criteria**: Request by a user with `viewer` role attempting an `admin` endpoint returns 403 Forbidden.
- **Dependencies**: Task 03.

### Task 05: Create Team Invitations Schema & Token Logic
- **Context Needed**: `src/db.ts`
- **Expected Output**: `team_invitations` table (`id`, `team_id`, `email`, `role`, `token`, `expires_at`, `status`: `'pending'|'accepted'|'expired'`).
- **Acceptance Criteria**: Expired or already-accepted tokens return 400 Bad Request.
- **Dependencies**: Task 03.

### Task 06: Implement Team Invitation Endpoints
- **Context Needed**: Task 04 RBAC middleware, Task 05 DDL
- **Expected Output**: `POST /api/teams/:id/invitations` and `POST /api/invitations/accept`.
- **Acceptance Criteria**: Valid invitation creation requires `admin` or `owner` role; acceptance creates a `team_memberships` record and invalidates the token.
- **Dependencies**: Task 04, Task 05.

### Task 07: Create Team Activity Feed Schema & Audit Logger
- **Context Needed**: `src/db.ts`, `src/logger.ts`
- **Expected Output**: `activity_logs` table (`id`, `team_id`, `actor_id`, `action`, `payload`, `created_at`) and helper `logTeamActivity()`.
- **Acceptance Criteria**: Sensitive team actions automatically insert structured activity entries into `activity_logs`.
- **Dependencies**: Task 03.

### Task 08: Implement Activity Feed API Endpoint
- **Context Needed**: Task 04 RBAC middleware, Task 07 Audit Logger
- **Expected Output**: `GET /api/teams/:id/activity` returning ordered chronological activity events.
- **Acceptance Criteria**: `GET /api/teams/:id/activity` returns 200 with JSON list of events sorted by `created_at DESC`.
- **Dependencies**: Task 07.

---

## 1.5 Interface Contracts (LEGO Connection Points)

### Contract: Task 01 & Task 03 $\rightarrow$ Task 02
- **Upstream Produces (Task 01 + Task 03)**:
  - Table `teams`: `id` (SERIAL), `name` (VARCHAR 100), `owner_id` (INT), `created_at`, `updated_at`.
  - Table `team_memberships`: `id` (SERIAL), `team_id` (INT FK), `user_id` (INT), `role` (`'owner'|'admin'|'member'|'viewer'`).
  - Unique constraint `team_memberships_team_user_unique` on `(team_id, user_id)`.
- **Downstream Expects (Task 02)**:
  - `POST /api/teams` creates team record AND automatically inserts initial owner into `team_memberships` with `role = 'owner'`.
  - Both tables are initialized prior to endpoint execution.

### Contract: Task 03 $\rightarrow$ Task 04
- **Upstream Produces (Task 03)**:
  - `team_memberships` table queryable by `(team_id, user_id)`.
- **Downstream Expects (Task 04)**:
  - `requireTeamRole(['owner', 'admin'])` middleware queries `team_memberships` for current user's role and permits or returns 403.


---

## 2. Full Prompts for Tasks 01–03

### Prompt 1 (Task 01: Create Teams Table DDL)
> "In `src/db.ts`, add DDL to `initDb()` for a `teams` table. The table must include:
> - `id` SERIAL PRIMARY KEY
> - `name` VARCHAR(100) NOT NULL
> - `owner_id` INT NOT NULL
> - `created_at` TIMESTAMPTZ DEFAULT NOW()
> - `updated_at` TIMESTAMPTZ DEFAULT NOW()
> Follow the exact `CREATE TABLE IF NOT EXISTS` pattern established in `src/db.ts`. Do not install new ORM packages or add external dependencies."

### Prompt 2 (Task 02: Team Creation & Retrieval API)
> "Create `src/routes/teams.ts` and mount it at `/api/teams` in `src/app.ts`. Implement two endpoints:
> 1. `POST /api/teams`: Accepts JSON `{ "name": string, "owner_id": number }`. Returns 201 Created with the inserted team record. If `name` or `owner_id` is missing, return 400 Bad Request `{ "error": "name and owner_id are required" }`.
> 2. `GET /api/teams`: Returns 200 OK with `{ "data": Team[] }` ordered by `id ASC`.
> Use the database pool imported from `../db` and log HTTP actions using `log()` from `../logger`."

### Prompt 3 (Task 03: Team Memberships & RBAC Schema)
> "In `src/db.ts`, add DDL to `initDb()` for a `team_memberships` table:
> - `id` SERIAL PRIMARY KEY
> - `team_id` INT NOT NULL REFERENCES teams(id) ON DELETE CASCADE
> - `user_id` INT NOT NULL
> - `role` VARCHAR(20) NOT NULL CHECK (role IN ('owner', 'admin', 'member', 'viewer'))
> - `created_at` TIMESTAMPTZ DEFAULT NOW()
> - Add a UNIQUE constraint named `team_memberships_team_user_unique` on `(team_id, user_id)`.
> Do not modify existing tables."

---

## 3. Critical Path & Risk Assessment

- **Critical Path**: Task 01 $\rightarrow$ Task 03 $\rightarrow$ Task 04 $\rightarrow$ Task 06 $\rightarrow$ Task 08.
- **Riskiest Task**: **Task 06 (Team Invitation Flow & Token Acceptance)**.
  - *Risk Factor*: High probability of race conditions during concurrent token acceptance, replay attacks, or security bypass if authorization/expiration checks are underspecified.
