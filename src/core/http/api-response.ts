import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import type { ErrorCode, FieldError } from "@/core/errors/app-error";

export interface PagingMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface SuccessSingleResponse<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
  timestamp: string;
}

export interface SuccessPaginatedResponse<T> {
  success: true;
  message: string;
  paging: PagingMeta;
  data?: T[];
  requestId: string;
  timestamp: string;
}

export interface ErrorResponse {
  success: false;
  errorCode: ErrorCode;
  message: string;
  errors?: FieldError[];
  requestId: string;
  timestamp: string;
}

/**
 * Normalizes incoming X-Correlation-Id (strips hyphens) or generates a 32-char hex UUID.
 */
export function resolveCorrelationId(request?: NextRequest | Request): string {
  const incoming = request?.headers?.get("x-correlation-id")?.trim();
  if (incoming) {
    const normalized = incoming.replace(/-/g, "");
    if (normalized.length > 0) return normalized;
  }
  return crypto.randomUUID().replace(/-/g, "");
}

/**
 * Formats server timestamp in WIB (+0700): "YYYY-MM-DD HH:mm:ss +0700"
 */
export function formatWibTimestamp(date = new Date()): string {
  const wibOffsetMs = 7 * 60 * 60 * 1000;
  const wib = new Date(date.getTime() + wibOffsetMs);
  const pad = (n: number) => String(n).padStart(2, "0");

  const yyyy = wib.getUTCFullYear();
  const mm = pad(wib.getUTCMonth() + 1);
  const dd = pad(wib.getUTCDate());
  const hh = pad(wib.getUTCHours());
  const mi = pad(wib.getUTCMinutes());
  const ss = pad(wib.getUTCSeconds());

  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss} +0700`;
}

function buildHeaders(requestId: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-Correlation-Id": requestId,
  };
}

export function ok<T>(
  data: T,
  message = "Operation completed successfully",
  requestId: string,
  status = 200
): NextResponse<SuccessSingleResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
      requestId,
      timestamp: formatWibTimestamp(),
    },
    { status, headers: buildHeaders(requestId) }
  );
}

export function created<T>(
  data: T,
  message = "Resource created successfully",
  requestId: string
): NextResponse<SuccessSingleResponse<T>> {
  return ok(data, message, requestId, 201);
}

/**
 * Base Response 2.2: Pagination
 * When a page has no records, `data` is omitted and `paging.totalCount` is 0.
 */
export function paginated<T>(
  items: T[],
  paging: { page: number; pageSize: number; totalCount: number },
  message = "Records retrieved successfully",
  requestId: string
): NextResponse<SuccessPaginatedResponse<T>> {
  const totalPages =
    paging.totalCount === 0 ? 0 : Math.ceil(paging.totalCount / paging.pageSize);

  const body: SuccessPaginatedResponse<T> = {
    success: true,
    message,
    paging: {
      page: paging.page,
      pageSize: paging.pageSize,
      totalCount: paging.totalCount,
      totalPages,
    },
    ...(items.length > 0 ? { data: items } : {}),
    requestId,
    timestamp: formatWibTimestamp(),
  };

  return NextResponse.json(body, { status: 200, headers: buildHeaders(requestId) });
}

export function fail(params: {
  statusCode: number;
  errorCode: ErrorCode;
  message: string;
  errors?: FieldError[];
  requestId: string;
}): NextResponse<ErrorResponse> {
  const body: ErrorResponse = {
    success: false,
    errorCode: params.errorCode,
    message: params.message,
    ...(params.errors && params.errors.length > 0 ? { errors: params.errors } : {}),
    requestId: params.requestId,
    timestamp: formatWibTimestamp(),
  };

  return NextResponse.json(body, {
    status: params.statusCode,
    headers: buildHeaders(params.requestId),
  });
}
