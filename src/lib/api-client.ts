export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiPaging {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ApiBaseResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  paging?: ApiPaging;
  errorCode?: string;
  errors?: ApiFieldError[];
  requestId: string;
  timestamp: string;
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly errors?: ApiFieldError[];
  public readonly requestId?: string;

  constructor(params: {
    statusCode: number;
    errorCode: string;
    message: string;
    errors?: ApiFieldError[];
    requestId?: string;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.statusCode = params.statusCode;
    this.errorCode = params.errorCode;
    this.errors = params.errors;
    this.requestId = params.requestId;
  }
}

function generateCorrelationId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID().replace(/-/g, "");
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
}

export function formatApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    if (err.errors && err.errors.length > 0) {
      return err.errors.map((e) => `${e.field}: ${e.message}`).join(", ");
    }
    return err.message || fallback;
  }
  return fallback;
}

export async function apiRequest<T>(
  url: string,
  init: RequestInit = {}
): Promise<ApiBaseResponse<T>> {
  const headers = new Headers(init.headers);
  if (!headers.has("X-Correlation-Id")) {
    headers.set("X-Correlation-Id", generateCorrelationId());
  }
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { ...init, headers });
  const json = (await response.json().catch(() => null)) as ApiBaseResponse<T> | null;

  if (!response.ok || !json || !json.success) {
    throw new ApiClientError({
      statusCode: response.status,
      errorCode: json?.errorCode || "INTERNAL_SERVER_ERROR",
      message: json?.message || "Permintaan gagal diproses.",
      errors: json?.errors,
      requestId: json?.requestId,
    });
  }

  return json;
}
