import { NextRequest, NextResponse } from "next/server";
import { AppError } from "@/core/errors/app-error";
import { fail, resolveCorrelationId } from "@/core/http/api-response";
import { logger } from "@/core/logger/logger";

export interface HandlerContext<P = Record<string, string>> {
  requestId: string;
  params: P;
}

type RouteHandlerFn<P = Record<string, string>> = (
  request: NextRequest,
  ctx: HandlerContext<P>
) => Promise<NextResponse>;

/**
 * Centralized API Route Wrapper:
 * - Resolves/generates X-Correlation-Id (requestId)
 * - Catches AppError (400/401/403/404/409/422) vs unexpected 500 errors
 * - Emits structured JSON logs with durationMs
 * - Guarantees standard Base Response envelope & headers on every exit path
 */
export function withApiHandler<P = Record<string, string>>(handler: RouteHandlerFn<P>) {
  return async (
    request: NextRequest,
    routeContext?: { params: Promise<P> }
  ): Promise<NextResponse> => {
    const startedAt = Date.now();
    const requestId = resolveCorrelationId(request);
    const { pathname } = new URL(request.url);

    try {
      const resolvedParams = routeContext?.params
        ? await routeContext.params
        : ({} as P);

      const response = await handler(request, { requestId, params: resolvedParams });
      response.headers.set("X-Correlation-Id", requestId);

      logger.info({
        requestId,
        event: "HTTP_REQUEST_COMPLETED",
        method: request.method,
        path: pathname,
        statusCode: response.status,
        durationMs: Date.now() - startedAt,
      });

      return response;
    } catch (error) {
      const durationMs = Date.now() - startedAt;

      if (error instanceof AppError) {
        logger.warn({
          requestId,
          event: "HTTP_APP_ERROR",
          method: request.method,
          path: pathname,
          statusCode: error.statusCode,
          errorCode: error.errorCode,
          durationMs,
          detail: error.errors ?? error.message,
        });

        return fail({
          statusCode: error.statusCode,
          errorCode: error.errorCode,
          message: error.message,
          errors: error.errors,
          requestId,
        });
      }

      logger.error({
        requestId,
        event: "HTTP_UNHANDLED_ERROR",
        method: request.method,
        path: pathname,
        statusCode: 500,
        errorCode: "INTERNAL_SERVER_ERROR",
        durationMs,
        detail: error instanceof Error ? error.message : String(error),
      });

      return fail({
        statusCode: 500,
        errorCode: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred. Please contact support or report this issue.",
        requestId,
      });
    }
  };
}

export function parsePaginationParams(
  searchParams: URLSearchParams,
  maxPageSize = 100
): {
  page: number;
  pageSize: number;
} {
  const rawPage = Number(searchParams.get("page") || "1");
  const rawPageSize = Number(searchParams.get("pageSize") || "20");

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawPageSize) && rawPageSize >= 1
      ? Math.min(maxPageSize, Math.floor(rawPageSize))
      : 20;

  return { page, pageSize };
}
