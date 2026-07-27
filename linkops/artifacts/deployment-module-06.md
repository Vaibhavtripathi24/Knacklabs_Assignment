# Production Readiness Zero-Downtime Deployment & Migration Plan

## 1. Blue-Green Deployment Architecture

```mermaid
graph TD
    Client[Production Web Traffic] --> ALB[AWS Application Load Balancer]
    
    subgraph Active Environment [Green - v1.4.0]
        Green1[App Pod 1]
        Green2[App Pod 2]
    end
    
    subgraph New Release Environment [Blue - v1.5.0]
        Blue1[App Pod 1]
        Blue2[App Pod 2]
    end
    
    ALB -- 100% Live Traffic --> Active Environment
    ALB -. 0% (Pre-flight Smoke Test) .-> New Release Environment
    
    DB[(Shared Database - Expand/Contract Schema)]
    Green1 --> DB
    Green2 --> DB
    Blue1 --> DB
    Blue2 --> DB
```

---

## 2. Expand-Contract Database Migration Flow

| Phase | Schema Action | V1 App Behavior | V2 App Behavior | Rollback Safety |
| :--- | :--- | :--- | :--- | :--- |
| **1. Expand** | Add `new_column` as NULLABLE or DEFAULT | Reads/writes `old_column`; ignores `new_column` | Reads/writes `new_column` with fallback | 100% Safe (Instant Rollback) |
| **2. Backfill** | Asynchronously copy data from `old_column` to `new_column` | Functional | Functional | 100% Safe |
| **3. Cutover** | Switch 100% HTTP traffic to Blue environment (v2) | Drained and terminated | Active | Fast Rollback |
| **4. Contract** | Drop `old_column` after 48h bake period | N/A (Decommissioned) | Reads/writes `new_column` exclusively | Permanent Cutover |

---

## 3. Automated Rollback Runbook (`rollback.sh`)

```bash
#!/usr/bin/env bash
set -eo pipefail

echo "==> Triggering instant ALB target group rollback..."
aws elbv2 modify-listener \
  --listener-arn arn:aws:elasticloadbalancing:us-east-1:123456789012:listener/app/linkops/12345 \
  --default-actions Type=forward,TargetGroupArn=arn:aws:elasticloadbalancing:us-east-1:123456789012:targetgroup/green-tg/67890

echo "==> Traffic reverted to Green (v1.4.0) in < 5 seconds. Inspecting blue container crash logs..."
```
