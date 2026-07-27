# System Design Rate Limiting & Traffic Protection Plan

## 1. Sliding Window Rate Limiter Design

```mermaid
graph TD
    Client[Client Request] --> MW[Rate Limiter Middleware]
    MW --> RedisLua{Redis Atomic Lua Script}
    RedisLua -- Under Limit (< 100 req/min) --> App[API Route Handler]
    RedisLua -- Exceeds Limit (>= 100 req/min) --> ERR[HTTP 429 Too Many Requests]
    App --> Headers[Set X-RateLimit Headers]
    ERR --> RetryHeader[Set Retry-After Header]
```

---

## 2. Redis Atomic Lua Script Implementation

```lua
-- KEYS[1]: Rate limit key (e.g. ratelimit:ip:192.168.1.1)
-- ARGV[1]: Current timestamp in milliseconds
-- ARGV[2]: Window size in milliseconds (e.g. 60000)
-- ARGV[3]: Maximum allowed requests in window (e.g. 100)

local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local clearBefore = now - window

-- 1. Remove elements outside current sliding window
redis.call('ZREMRANGEBYSCORE', key, '-inf', clearBefore)

-- 2. Count requests in current window
local currentRequests = redis.call('ZCARD', key)

if currentRequests < limit then
    -- 3. Add current request timestamp to ZSET
    redis.call('ZADD', key, now, now)
    redis.call('EXPIRE', key, math.ceil(window / 1000))
    return {1, limit - currentRequests - 1, math.ceil(window / 1000)} -- Allowed
else
    return {0, 0, math.ceil(window / 1000)} -- Blocked (HTTP 429)
end
```

---

## 3. Rate Limit Response Contract & Headers

```json
// HTTP 429 Too Many Requests
{
  "statusCode": 429,
  "error": "Too Many Requests",
  "message": "API rate limit exceeded. Maximum 100 requests per 60 seconds allowed.",
  "retryAfterSeconds": 42
}
```

**Standard Response Headers**:
- `X-RateLimit-Limit`: `100`
- `X-RateLimit-Remaining`: `0`
- `X-RateLimit-Reset`: `1784746800`
- `Retry-After`: `42`
