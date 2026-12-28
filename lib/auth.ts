import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import argon2 from "argon2";
import { db } from "./db";
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function login(email: string, password: string) {
  const u = await db.user.findUnique({ where: { email } });
  if (!u || !u.active || (u.lockedUntil && u.lockedUntil > new Date())) return false;
  if (!(await argon2.verify(u.passwordHash, password))) {
    const { failedLogins } = await db.user.update({ where: { id: u.id }, data: { failedLogins: { increment: 1 } } });
    if (failedLogins >= 5) await db.user.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + 9e5) } });
    return false;
  }
  await db.user.update({ where: { id: u.id }, data: { failedLogins: 0, lockedUntil: null } });
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 8 * 36e5);
  await db.session.create({ data: { tokenHash: hash(token), userId: u.id, expiresAt } });
  (await cookies()).set("sid", token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", expires: expiresAt, path: "/" });
  return true;
}
/** Consulta o banco a cada requisição: usuário revogado perde o acesso na hora. */
export async function currentUser() {
  const t = (await cookies()).get("sid")?.value;
  const s = t ? await db.session.findUnique({ where: { tokenHash: hash(t) }, include: { user: true } }) : null;
  return s && s.expiresAt > new Date() && s.user.active ? s.user : null;
}
export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}

export async function logout() {
  const jar = await cookies();
  const t = jar.get("sid")?.value;
  if (t) await db.session.deleteMany({ where: { tokenHash: hash(t) } });
  jar.delete("sid");
  redirect("/login");
}
