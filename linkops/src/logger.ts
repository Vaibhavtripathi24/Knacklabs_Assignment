export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

// Fixed: process.env.LOG_LEVEL takes precedence over default level
export const activeLogLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 'info';

function sanitize(val: unknown): unknown {
  if (typeof val === 'string') {
    return val.replace(/[\r\n]/g, (c) => (c === '\n' ? '\\n' : '\\r'));
  }
  if (Array.isArray(val)) {
    return val.map(sanitize);
  }
  if (val && typeof val === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      cleaned[k] = sanitize(v);
    }
    return cleaned;
  }
  return val;
}

export function log(level: LogLevel, msg: string, meta: Record<string, unknown> = {}) {
  if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[activeLogLevel]) {
    return; // Suppressed by log level filter
  }

  const sanitizedMeta = sanitize(meta) as Record<string, unknown>;
  const payload = {
    ts: new Date().toISOString(),
    level,
    msg: sanitize(msg),
    ...sanitizedMeta,
  };

  if (level === 'error' || level === 'warn') {
    console.error(JSON.stringify(payload));
  } else {
    console.log(JSON.stringify(payload));
  }
}
