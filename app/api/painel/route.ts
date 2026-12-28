import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { customerScope, dealScope } from "@/lib/rbac";
export const dynamic = "force-dynamic";
export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json({ erro: "Não autenticado" }, { status: 401 });
  if (!["MASTER", "MANAGER"].includes(u.role)) return NextResponse.json({ erro: "Sem permissão" }, { status: 403 });
  const where = customerScope(u);
  const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  const [total, noMes, origens, corretores, negocios] = await Promise.all([
    db.customer.count({ where }),
    db.customer.count({ where: { ...where, createdAt: { gte: mes } } }),
    db.customer.groupBy({ by: ["origin"], where, _count: true, orderBy: { _count: { origin: "desc" } } }),
    db.customer.groupBy({ by: ["agentId"], where, _count: true, orderBy: { _count: { agentId: "desc" } }, take: 10 }),
    db.deal.groupBy({ by: ["status"], where: dealScope(u), _count: true }),
  ]);
  const nomes = new Map((await db.user.findMany({ where: { id: { in: corretores.map((c) => c.agentId) } }, select: { id: true, name: true } })).map((x) => [x.id, x.name]));
  const n = (s: string) => negocios.find((x) => x.status === s)?._count ?? 0;
  return NextResponse.json({
    total, noMes,
    origens: origens.map((o) => ({ origin: o.origin, count: o._count, pct: total ? Math.round((o._count / total) * 100) : 0 })),
    equipe: corretores.map((c) => ({ name: nomes.get(c.agentId) ?? "—", count: c._count })),
    negocios: { abertos: n("OPEN"), ganhos: n("WON"), perdidos: n("LOST") },
    at: new Date().toISOString(),
  }, { headers: { "Cache-Control": "no-store" } });
}
