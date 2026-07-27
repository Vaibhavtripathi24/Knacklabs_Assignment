# Linkops Architecture Summary & Extension Points

## 1. Folder Structure Overview
- `src/app.ts`: Express application bootstrap, middleware configuration, and HTTP request logger integration.
- `src/db.ts`: PostgreSQL connection pool setup (`pg.Pool`), DDL schema initialization (`initDb()`), and table seeding logic.
- `src/logger.ts`: Structured JSON logging module with log-level filtering (`LOG_LEVEL` environment variable) and control character sanitization against CRLF injection.
- `src/routes/`: Route modules separated by domain (`links.ts`, `admin.ts`, `redirect.ts`).
- `scripts/`: Regression test suites and synthetic reproduction scripts (`repro-race.ts`, `module-03-validation-proof.ts`).

## 2. Data Models & Relationships
- **`links` Table**:
  - Columns: `id` (SERIAL PRIMARY KEY), `code` (VARCHAR(20) UNIQUE NOT NULL), `long_url` (TEXT NOT NULL), `created_at` (TIMESTAMPTZ DEFAULT NOW()).
- **`analytics` Table**:
  - Columns: `id` (SERIAL PRIMARY KEY), `link_id` (INT FK -> links(id) ON DELETE CASCADE), `timestamp_bucket` (VARCHAR(20) NOT NULL), `count` (INT DEFAULT 1), `last_accessed_at` (TIMESTAMPTZ DEFAULT NOW()).
  - Constraints: Unique constraint `analytics_link_id_bucket_unique` on `(link_id, timestamp_bucket)`.

## 3. API Routes & Endpoints
- `GET /health`: Public health check, returns `{ ok: true }`.
- `POST /links`: Creates a short link; validates destination URL and generates a 7-character code.
- `GET /:code`: Public short link redirect; resolves `code`, performs atomic analytics upsert, and returns `302 Found`.
- `GET /api/admin/links`: Paginated admin list; supports `page` & `limit` query parameters with `ORDER BY id ASC`.
- `DELETE /api/admin/links/:id`: Admin endpoint to delete a link by primary key ID.

## 4. Extension Points
- **New API Routes**: Add new express router files in `src/routes/<domain>.ts` and mount them in `src/app.ts`.
- **New Data Models**: Extend `initDb()` in `src/db.ts` with DDL statements and foreign key constraints.
- **Middleware Expansion**: Add request-level middleware functions directly to `app.use()` pipeline in `src/app.ts`.
- **Background Jobs**: Asynchronous workers can consume Redis/Bull queues by referencing `src/db.ts` pool directly.
