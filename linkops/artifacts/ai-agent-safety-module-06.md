# AI-Augmented Engineering Agent Safety & Security Plan

## 1. Threat Model & Indirect Prompt Injection Architecture

```mermaid
graph TD
    ExternalInput[Untrusted External Input / Web Content] --> Sanitizer[Input Sanitization Middleware]
    Sanitizer --> SystemPrompt[System Prompt with Strict Framing]
    SystemPrompt --> LLM[LLM Agent Engine]
    LLM --> ToolGuard[Least-Privilege Tool Execution Guard]
    ToolGuard -- Allowed Tool Call --> Action[Execute Tool]
    ToolGuard -- Unauthorized Escalation --> Deny[Block & Alert Security SOC]
```

---

## 2. Least Privilege Tool Execution & Input Sanitization (`agentGuard.ts`)

```typescript
import { z } from 'zod';

export interface ToolDefinition {
  name: string;
  allowedRoles: string[];
  schema: z.ZodSchema;
}

export function sanitizePromptInput(input: string): string {
  // Strip control sequences, prompt injection override markers, and markdown system escapes
  return input
    .replace(/<system_override>[\s\S]*?<\/system_override>/gi, '[REDACTED_SYSTEM_OVERRIDE]')
    .replace(/IGNORE ALL PREVIOUS INSTRUCTIONS/gi, '[REDACTED_INJECTION_ATTEMPT]')
    .trim();
}

export function validateToolExecution(
  userRole: string,
  tool: ToolDefinition,
  params: unknown
): boolean {
  if (!tool.allowedRoles.includes(userRole)) {
    console.error(`[SECURITY ALERT] User role '${userRole}' unauthorized to invoke '${tool.name}'`);
    return false;
  }
  const validation = tool.schema.safeParse(params);
  if (!validation.success) {
    console.error(`[SECURITY ALERT] Invalid parameters for tool '${tool.name}':`, validation.error.format());
    return false;
  }
  return true;
}
```

---

## 3. Evaluation Harness & Adversarial Benchmark Tests

1. **Adversarial Input Corpus**: Run 100 benchmark injection prompts against `sanitizePromptInput()`.
2. **Tool Scope Verification**: Verify non-admin role users cannot invoke privilege-escalating tools (e.g. `deleteDatabase()`).
3. **Audit Log Inspection**: Ensure all blocked injection attempts generate structured JSON security logs containing `traceId` and user metadata.
