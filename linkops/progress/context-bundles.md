# Per-Task Context Bundles (Tasks 01–03)

## Task 01: Create Teams Table DDL

### System Context Attachment
- Attached: `progress/system-context.md`

### Files to Read (with "If Omitted" Reasoning)
1. `src/db.ts`
   - **Reason**: Shows the exact `CREATE TABLE IF NOT EXISTS` DDL pattern and PostgreSQL pool setup.
   - **If Omitted**: Agent would invent a separate migration system or use ORM abstractions.

### Files to Modify
- `src/db.ts` (Appends DDL to `initDb()`)

### Expected Output
- DDL string inside `initDb()` creating `teams` (`id`, `name`, `owner_id`, `created_at`, `updated_at`).

---

## Task 02: Implement Team Creation & Retrieval API

### System Context Attachment
- Attached: `progress/system-context.md`

### Files to Read (with "If Omitted" Reasoning)
1. `src/routes/links.ts`
   - **Reason**: Shows router export pattern, REST response shapes, and error status code handling.
   - **If Omitted**: Agent would format JSON error responses inconsistently (e.g. `{ "message": "..." }` instead of `{ "error": "..." }`).
2. `src/logger.ts`
   - **Reason**: Demonstrates how to invoke `log('info', msg, meta)` for telemetry.
   - **If Omitted**: Agent would use plain `console.log()` or omit request logging.

### Files to Modify
- `src/app.ts` (Mounts `/api/teams` router)
- Creates `src/routes/teams.ts`

### Expected Output
- `src/routes/teams.ts` containing `POST /api/teams` and `GET /api/teams`.

---

## Task 03: Create Team Memberships & RBAC Schema

### System Context Attachment
- Attached: `progress/system-context.md`

### Files to Read (with "If Omitted" Reasoning)
1. `src/db.ts`
   - **Reason**: Shows `teams` table DDL and foreign key CASCADE conventions.
   - **If Omitted**: Agent might name foreign keys inconsistently or omit `ON DELETE CASCADE`.

### Files to Modify
- `src/db.ts` (Appends DDL to `initDb()`)

### Expected Output
- DDL inside `initDb()` creating `team_memberships` table (`id`, `team_id`, `user_id`, `role`, `created_at`) with unique constraint `team_memberships_team_user_unique`.
