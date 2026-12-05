import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAdminSession, signAdminSession, type AdminSessionPayload } from "@/lib/auth";
import { UnauthorizedError } from "@/core/errors/app-error";
import { Validator } from "@/core/validation/validator";

export async function verifyActiveAdminSession(): Promise<{
  session: AdminSessionPayload | null;
  reason?: "expired" | "replaced";
}> {
  const session = await getAdminSession();
  if (!session) return { session: null, reason: "expired" };

  const admin = await prisma.adminUser.findUnique({
    where: { id: session.sub },
    select: { activeSessionId: true, role: true },
  });

  if (!admin || admin.role !== "SUPER_ADMIN") {
    return { session: null, reason: "expired" };
  }
  if (!admin.activeSessionId || admin.activeSessionId !== session.sid) {
    return { session: null, reason: "replaced" };
  }
  return { session };
}

export async function requireSuperAdmin(): Promise<AdminSessionPayload> {
  const { session, reason } = await verifyActiveAdminSession();
  if (!session) {
    if (reason === "replaced") {
      throw new UnauthorizedError(
        "Sesi Anda berakhir karena akun ini login di perangkat lain.",
        "SESSION_REPLACED"
      );
    }
    throw new UnauthorizedError("Super Admin authentication required", "UNAUTHORIZED");
  }
  return session;
}

export async function logoutSuperAdmin(): Promise<void> {
  const session = await getAdminSession();
  if (!session) return;
  await prisma.adminUser
    .updateMany({
      where: { id: session.sub, activeSessionId: session.sid },
      data: { activeSessionId: null },
    })
    .catch(() => {});
}

export async function loginSuperAdmin(rawBody: Record<string, unknown>) {
  const v = new Validator();
  const email = v.requireEmail("email", rawBody.email);
  const password = v.requireString("password", rawBody.password);
  v.throwIfInvalid();

  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin || admin.role !== "SUPER_ADMIN") {
    throw new UnauthorizedError(
      "Email atau password Super Admin tidak valid.",
      "INVALID_CREDENTIALS"
    );
  }

  const isValid = await bcrypt.compare(password, admin.passwordHash);
  if (!isValid) {
    throw new UnauthorizedError(
      "Email atau password Super Admin tidak valid.",
      "INVALID_CREDENTIALS"
    );
  }

  // Enforce single active device: persist session ID & sign JWT in parallel
  const sid = crypto.randomUUID();
  const [, token] = await Promise.all([
    prisma.adminUser.update({
      where: { id: admin.id },
      data: { activeSessionId: sid },
    }),
    signAdminSession({
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: "SUPER_ADMIN",
      sid,
    }),
  ]);

  return {
    token,
    user: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    },
  };
}
