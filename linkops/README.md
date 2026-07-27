# OrderFlow Service

OrderFlow is a Python (FastAPI) REST microservice for an e-commerce platform. It manages the complete order lifecycle from initial placement, status lookups, and payment processing, to asynchronous refund processing via Celery and Redis.

---

## Service Architecture & System Requirements

### Port Summary & Dependencies
| Component | Technology | Default Port | Connection Variable | Optional / Required |
| :--- | :--- | :--- | :--- | :--- |
| **API Service** | Python 3.11 / FastAPI | `8080` | `PORT=8080` | **Required** |
| **Database** | PostgreSQL 15 | `5432` | `DATABASE_URL` | **Required** |
| **Cache & Queue** | Redis 7 | `6379` | `REDIS_URL` / `CELERY_BROKER_URL` | Optional (API degrades without cache) |
| **Background Worker** | Celery 5 | N/A | `CELERY_BROKER_URL` | **Required for Refunds** |

### Prerequisites Verification & Installation
Verify that your local environment has Python 3.11+, Docker, and Git installed before beginning.

```bash
# 1. Check Python version (Must be 3.11 or higher)
python3 --version || echo "Python 3 missing. Install via: brew install python@3.11 or choco install python --version=3.11"

# 2. Check Docker Desktop / Engine status
docker info >/dev/null 2>&1 && echo "Docker is running" || echo "Docker missing/stopped. Start Docker Desktop."

# 3. Check Git installation
git --version || echo "Git missing. Install via: https://git-scm.com/downloads"
```

---

## Environment Variables Configuration

Copy the sample environment file to create your local `.env` configuration:

```bash
cp .env.example .env
```

Ensure `.env` contains the following exact key-value pairs:

```env
DATABASE_URL=postgresql://user:pass@localhost:5432/orderflow
REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/1
AUTH_SERVICE_URL=https://auth.internal.company.com
STRIPE_API_KEY=sk_test_51MockStripeKeyForLocalDev123
SENTRY_DSN=https://mock_sentry@sentry.io/12345
PORT=8080
LOG_LEVEL=INFO
```

---

## Local Development Setup

Execute these exact copy-pasteable commands in sequence to launch the dependencies, apply database migrations, and start the local server:

```bash
# Step 1: Clone repository & navigate to directory
git clone https://github.com/company/orderflow.git && cd orderflow

# Step 2: Create and activate Python virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows PowerShell use: .\venv\Scripts\Activate.ps1

# Step 3: Install all dependencies
pip install --upgrade pip && pip install -r requirements.txt

# Step 4: Start local PostgreSQL 15 & Redis 7 containers
docker run -d --name orderflow-postgres -e POSTGRES_USER=user -e POSTGRES_PASSWORD=pass -e POSTGRES_DB=orderflow -p 5432:5432 postgres:15
docker run -d --name orderflow-redis -p 6379:6379 redis:7

# Step 5: Run database migrations
alembic upgrade head

# Step 6: Start Celery background worker (in a separate terminal)
celery -A orderflow.worker worker --loglevel=info

# Step 7: Start FastAPI API server on port 8080
uvicorn orderflow.main:app --host 0.0.0.0 --port 8080 --reload
```

---

## Running Automated Tests

Run the unit and integration test suite locally to verify your setup:

```bash
# Run pytest with coverage report
pytest tests/ -v --cov=orderflow
```

---

## Deployment & Rollback Procedures

Deployments are managed automatically via GitHub Actions pipelines using Helm.

### Manual Rollback (Production Emergency)
If a bad deployment occurs in production, execute the following command to rollback to the previous release immediately:

```bash
helm rollback orderflow --namespace production
```

---

## Team Contacts & Support Channels

| Support Domain | Escalation Channel / Contact |
| :--- | :--- |
| **On-Call Rotation** | Slack `#orderflow-oncall` \| PagerDuty Policy: `OrderFlow Primary` |
| **Service Owner** | Platform Payments Team |
| **Database Support** | Slack `#data-eng` |
| **Deployment / Infra** | Slack `#platform-infra` |
