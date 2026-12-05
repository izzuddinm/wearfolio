type LogLevel = "INFO" | "WARN" | "ERROR";

interface LogEntry {
  level: LogLevel;
  requestId: string;
  event: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  errorCode?: string;
  detail?: unknown;
  timestamp: string;
}

function emit(entry: LogEntry) {
  const serialized = JSON.stringify(entry);
  if (entry.level === "ERROR") {
    console.error(serialized);
  } else if (entry.level === "WARN") {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
}

export const logger = {
  info: (payload: Omit<LogEntry, "level" | "timestamp">) =>
    emit({ ...payload, level: "INFO", timestamp: new Date().toISOString() }),
  warn: (payload: Omit<LogEntry, "level" | "timestamp">) =>
    emit({ ...payload, level: "WARN", timestamp: new Date().toISOString() }),
  error: (payload: Omit<LogEntry, "level" | "timestamp">) =>
    emit({ ...payload, level: "ERROR", timestamp: new Date().toISOString() }),
};
