import { cookies } from "next/headers";
import getDb, { uid } from "./db";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "merchant" | "admin";
  status: "pending" | "approved" | "suspended";
  business_name: string | null;
};

const COOKIE = "gp_session";
const TTL_DAYS = 7;

export async function createSession(userId: string) {
  const db = await getDb();
  const id = uid();
  const expires = new Date(Date.now() + TTL_DAYS * 86400000).toISOString();
  await db.prepare("INSERT INTO sessions (id,user_id,expires_at) VALUES (?,?,?)").run(id, userId, expires);
  const jar = await cookies();
  jar.set(COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.prepare("DELETE FROM sessions WHERE id=?").run(token);
  }
  jar.set(COOKIE, "", { httpOnly: true, path: "/", expires: new Date(0) });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const row = (await db.prepare(
    `SELECT u.id,u.name,u.email,u.phone,u.role,u.status,u.business_name
     FROM sessions s JOIN users u ON u.id=s.user_id
     WHERE s.id=? AND s.expires_at > NOW()`
  ).get(token)) as SessionUser | undefined;
  if (!row) return null;
  return row;
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw new Error("UNAUTHENTICATED");
  return user;
}

export async function requireApprovedUser(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.status !== "approved") throw new Error("NOT_APPROVED");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new Error("FORBIDDEN");
  return user;
}
