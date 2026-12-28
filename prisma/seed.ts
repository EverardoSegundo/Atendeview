import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
const db = new PrismaClient();
async function main() {
  const senha = process.env.SEED_PASSWORD;
  if (!senha || senha.length < 12) throw new Error("Defina SEED_PASSWORD (12+ caracteres)");
  const team = await db.team.upsert({ where: { name: "Locação" }, update: {}, create: { name: "Locação" } });
  const passwordHash = await argon2.hash(senha, { type: argon2.argon2id });
  for (const role of ["MASTER", "MANAGER", "AGENT", "ADMINISTRATIVE"] as const) {
    const email = `${role.toLowerCase()}@demo.local`;
    await db.user.upsert({
      where: { email },
      update: { passwordHash, failedLogins: 0, lockedUntil: null, active: true },
      create: { email, name: `Demo ${role}`, role, passwordHash, teamId: team.id },
    });
  }
  console.log("Senha dos usuários de teste redefinida.");
}
main().finally(() => db.$disconnect());
