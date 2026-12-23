import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { customerScope } from "@/lib/rbac";
export default async function Page() {
  const u = await requireUser();
  if (!["MASTER", "MANAGER"].includes(u.role)) redirect("/clientes");
  const where = customerScope(u);
  const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  const [total, noMes, origens, corretores] = await Promise.all([
    db.customer.count({ where }),
    db.customer.count({ where: { ...where, createdAt: { gte: mes } } }),
    db.customer.groupBy({ by: ["origin"], where, _count: true, orderBy: { _count: { origin: "desc" } } }),
    db.customer.groupBy({ by: ["agentId"], where, _count: true, orderBy: { _count: { agentId: "desc" } } }),
  ]);
  const nomes = new Map((await db.user.findMany({ where: { id: { in: corretores.map((c) => c.agentId) } }, select: { id: true, name: true } })).map((x) => [x.id, x.name]));
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const Card = ({ t, v }: { t: string; v: number }) => <div className="card"><p className="label">{t}</p><p className="font-display text-4xl">{v}</p></div>;
  return (
    <div className="space-y-6">
      <div><p className="label">Visão {u.role === "MASTER" ? "master" : "do gestor"}</p><h1>Painel da gestão</h1></div>
      <div className="grid gap-3 sm:grid-cols-2"><Card t="Clientes no total" v={total} /><Card t="Novos neste mês" v={noMes} /></div>
      <div className="grid gap-3 md:grid-cols-2">
        <section className="card"><h2 className="text-2xl mb-2">Canais de chegada</h2>
          {origens.length === 0 ? <p className="text-muted">Sem clientes ainda.</p> : origens.map((o) => <p key={o.origin} className="flex justify-between border-t border-line py-2"><span className="font-bold">{o.origin}</span><span className="font-mono text-sm text-accent">{o._count} · {pct(o._count)}%</span></p>)}</section>
        <section className="card"><h2 className="text-2xl mb-2">Equipe</h2>
          {corretores.length === 0 ? <p className="text-muted">Sem clientes ainda.</p> : corretores.map((c) => <p key={c.agentId} className="flex justify-between border-t border-line py-2"><span className="font-bold">{nomes.get(c.agentId)}</span><span className="font-mono text-sm">{c._count} clientes</span></p>)}</section>
      </div>
      <p className="text-sm text-muted">Visitas, negócios fechados e tempo de resposta aparecem quando funis, visitas e WhatsApp forem ligados.</p>
    </div>
  );
}
