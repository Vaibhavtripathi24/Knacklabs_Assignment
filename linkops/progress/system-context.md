# System-Level Context Document (Architecture & Conventions)

## 1. Project Architecture
- **Framework**: Node.js + Express (v4) + TypeScript (`tsx watch`).
- **File Structure**:
  - `src/app.ts`: Express application entry point, middleware, and route mounting.
  - `src/db.ts`: PostgreSQL `pg.Pool` database client and embedded DDL schema initialization.
  - `src/logger.ts`: Structured JSON logging module (`log(level, msg, meta)`).
  - `src/routes/`: Route handlers grouped by domain (`links.ts`, `admin.ts`, `redirect.ts`, `teams.ts`).

## 2. Coding & Naming Conventions
- **Database Tables/Columns**: `snake_case` (e.g., `team_id`, `created_at`, `timestamp_bucket`).
- **TypeScript Code**: `camelCase` for variables and function names (`reqId`, `duration_ms`).
- **REST Endpoints**: `/api/<domain>` for application features, lowercase plural endpoints (`/api/teams`, `/api/admin/links`).

## 3. Error Handling Convention
All API error responses follow the standard JSON object shape:
```json
{ "error": "Human-readable error description" }
```

**Status Codes**:
- `400 Bad Request`: Validation errors or missing required fields (`{ "error": "name and owner_id are required" }`).
- `401 Unauthorized`: Missing authentication headers (`{ "error": "Authentication required" }`).
- `403 Forbidden`: Insufficient RBAC privileges (`{ "error": "Forbidden: Requires admin role" }`).
- `404 Not Found`: Requested resource does not exist (`{ "error": "Link not found" }`).
- `500 Internal Error`: Unexpected database or system exception (`{ "error": "Internal error" }`).

**CRITICAL NEGATIVE CONSTRAINTS**:
- Do NOT use top-level keys like `"status": "error"`, `"statusCode": 400`, or `"message": "..."`.
- Do NOT format errors as raw strings or HTML.
- ALWAYS use `res.status(code).json({ error: "description" })`.


## 4. Hard Constraints
- **Dependencies**: Do NOT install new npm packages (e.g., Prisma, TypeORM, Zod). Use standard Node.js built-ins and `pg` pool.
- **Database Access**: All SQL queries must execute via `pool.query()` imported from `../db`.
- **Logging**: All request lifecycle events must be logged via `log(level, msg, meta)` imported from `../logger`.
