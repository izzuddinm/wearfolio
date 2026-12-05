import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getAdminSession, signAdminSession, type AdminSessionPayload } from "@/lib/auth";
import { UnauthorizedError } from "@/core/errors/app-error";
import { Validator } from "@/core/validation/validator";

export async function requireSuperAdmin(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new UnauthorizedError("Super Admin authentication required", "UNAUTHORIZED");
  }
  return session;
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

  const token = await signAdminSession({
    sub: admin.id,
    email: admin.email,
    name: admin.name,
    role: "SUPER_ADMIN",
  });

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
