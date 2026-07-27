# Code Review: Add user summary generation

## Decision
**Changes Requested** — The logic is self-contained and clear, but there is one critical runtime bug that must be resolved before merging.

---

## Strengths
- **Pure Function & Side-Effect Free**: Great work keeping `generate_user_summary` a pure function. It accepts input, computes a result, and returns data without mutating global state or performing unnecessary side effects.
- **Clear Business Domain Logic**: The docstring clearly states the purpose, and the health classification logic captures important domain concepts cleanly.

---

## Required Changes (Bugs)

### 1. Potential `ZeroDivisionError` Crash
- **Location**: `d["average_account_age"] = total_age / cnt`
- **Issue**: If the `users` input list contains zero active users (`cnt == 0`), dividing `total_age` by `cnt` will raise a `ZeroDivisionError` at runtime and crash the application.
- **Suggested Fix**: Add a defensive check before calculating the average:
  ```python
  d["average_account_age"] = (total_age / cnt) if cnt > 0 else 0.0
  ```

---

## Suggestions (Readability / Style)

### 1. Variable Naming Clarity
- **Location**: `d`, `cnt`, `cnt2`, `total_age`
- **Issue**: Variable names like `cnt` and `cnt2` make it difficult for future maintainers to immediately distinguish active vs. inactive user counts.
- **Suggestion**: Consider renaming variables to self-describing names:
  ```python
  active_count = 0
  inactive_count = 0
  summary = {}
  ```

### 2. Pythonic List Iteration
- **Location**: `for i in range(len(users)): user = users[i]`
- **Suggestion**: Simplify loop syntax by iterating directly over `users`:
  ```python
  for user in users:
      if user["status"] == "active":
          # ...
  ```

### 3. Deeply Nested Health Classification Logic
- **Location**: `if cnt > cnt2: ...`
- **Suggestion**: The deeply nested `if/else` block can be flattened using guard clauses or extracted into a dedicated helper function like `_calculate_health(active_count, inactive_count, avg_age)`.

---

## Final Verdict
Once the `ZeroDivisionError` check is added, this PR is ready to merge! The readability suggestions are non-blocking optional improvements for future iterations.
