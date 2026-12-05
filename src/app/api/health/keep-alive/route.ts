import { prisma } from "@/lib/prisma";
import { ok } from "@/core/http/api-response";
import { UnauthorizedError } from "@/core/errors/app-error";
import { withApiHandler } from "@/core/http/route-handler";

export const dynamic = "force-dynamic";

export const GET = withApiHandler(async (request, { requestId }) => {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = request.headers.get("authorization") ?? "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      throw new UnauthorizedError("Invalid cron authorization token.");
    }
  }

  const startedAt = Date.now();
  await prisma.$queryRaw`SELECT 1`;
  const latencyMs = Date.now() - startedAt;

  return ok(
    {
      status: "ok",
      database: "connected",
      latencyMs,
      timestamp: new Date().toISOString(),
    },
    "Database keep-alive ping succeeded",
    requestId
  );
});
