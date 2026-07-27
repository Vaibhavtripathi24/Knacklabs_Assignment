# Debugging & Incident Response Runbook & Severity Triage Plan

## 1. Incident Severity Matrix (SEV-1 to SEV-3)

| Severity Level | Trigger Criteria | MTTR Goal | Escalation Protocol | Communication Cadence |
| :--- | :--- | :--- | :--- | :--- |
| **SEV-1 (Critical)** | Core URL Redirect service down (> 5% error rate) or data breach | < 15 minutes | Page IC + On-Call SRE + VP Engineering immediately | Every 15 minutes to #incident-updates |
| **SEV-2 (Major)** | Non-critical path feature down (e.g. analytics dashboard delay) | < 60 minutes | Page On-Call Tech Lead | Every 30 minutes to #incident-updates |
| **SEV-3 (Minor)** | Minor UI cosmetic glitch or non-blocking internal admin tool bug | < 24 hours | Create Jira ticket for next sprint | Daily summary |

---

## 2. Incident Command System (ICS) Roles & Responsibilities

```mermaid
graph TD
    IC[Incident Commander - Directs Incident Strategy] --> OL[Operations Lead - Executes Mitigations]
    IC --> CL[Communications Lead - Stakeholder Updates]
    IC --> Scribe[Scribe - Records Timeline & Actions]
```

---

## 3. Incident Communication Templates

### A. Initial Customer Notification (T+5 minutes)
> **[INVESTIGATING] Increased Error Rates on Link Redirection Service**  
> We are currently investigating an issue impacting short link redirects. Users may experience HTTP 500 errors or timeout delays. Our engineering team is actively mitigating the problem. Next update in 15 minutes.

### B. All-Clear Resolution Notice (T+25 minutes)
> **[RESOLVED] Link Redirection Service Fully Restored**  
> The incident causing HTTP 500 errors on short link redirects has been fully resolved. Traffic was rerouted at 19:20 UTC and service error rates have returned to 0.0%. A detailed postmortem will be published within 48 hours.
