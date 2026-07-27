# AI-Augmented Engineering Multi-Agent Review & Refactoring Plan

## 1. Multi-Agent Code Review Pipeline

```mermaid
graph TD
    PR[Git Pull Request Diff] --> AgentSec[Security Agent - OWASP & SQLi]
    PR --> AgentPerf[Performance Agent - N+1 & Memory Leaks]
    PR --> AgentContract[API Contract Agent - DTO & Type Safety]
    
    AgentSec --> Aggregator[Review Aggregator Script]
    AgentPerf --> Aggregator
    AgentContract --> Aggregator
    
    Aggregator --> CIGate[CI Security & Quality Gate PASS/FAIL]
```

---

## 2. Specialized Subagent System Prompts

```markdown
### Security Auditor Prompt:
"You are an expert Application Security Engineer. Analyze the provided Git diff strictly for:
1. SQL Injection, XSS, and Remote Code Execution risks.
2. Hardcoded secrets, API keys, or JWT private keys.
3. Broken Access Control or missing authorization checks.
Do NOT report formatting, whitespace, or subjective code style. Output findings as a JSON array of objects containing { file, line, severity: 'HIGH'|'CRITICAL', description, remediation }."

### Performance & Scalability Auditor Prompt:
"You are a Principal Database & Performance Engineer. Analyze the provided Git diff strictly for:
1. Unindexed database queries and N+1 query patterns.
2. Unreleased connection pool resources or un-evicted memory caches.
3. Synchronous blocking operations on the event loop.
Output findings as a JSON array containing { file, line, metricImpact, remediation }."
```

---

## 3. Automated Refactoring & Verification Protocol

1. **AI Refactoring Generation**: Generate proposed refactored code block under negative constraints.
2. **Empirical Static Analysis Gate**: Run `npm run lint` and `npx tsc --noEmit` on AI refactored code.
3. **Regression Test Execution**: Execute `npm test` to verify zero functional regressions before merge.
