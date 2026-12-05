import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "wearfolio_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 30 * 60; // 30 minutes idle timeout

export interface AdminSessionPayload {
  sub: string;
  email: string;
  name: string;
  role: "SUPER_ADMIN";
  sid: string;
}

function getSecretKey() {
  const secret = process.env.JWT_SECRET || "wearfolio-super-admin-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export async function signAdminSession(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({
    email: payload.email,
    name: payload.name,
    role: payload.role,
    sid: payload.sid,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifyAdminSession(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      payload.role !== "SUPER_ADMIN" ||
      !payload.sub ||
      typeof payload.email !== "string" ||
      typeof payload.sid !== "string" ||
      !payload.sid
    ) {
      return null;
    }
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : "Super Admin",
      role: "SUPER_ADMIN",
      sid: payload.sid,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminSession(token);
}
