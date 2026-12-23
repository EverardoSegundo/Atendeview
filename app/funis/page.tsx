import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { customerScope, dealScope } from "@/lib/rbac";
import { PIPELINES, type PipelineKey } from "@/lib/pipelines";
import { Board } from "@/components/Board";
import { SubmitButton } from "@/components/SubmitButton";
import { criarNegocio, moverNegocio } from "./actions";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const u = await requireUser();
  if (u.role === "ADMINISTRATIVE") redirect("/clientes");
  const sp = await searchParams;
  const p = (sp.p && sp.p in PIPELINES ? sp.p : "RENTAL") as PipelineKey;
  const cfg = PIPELINES[p];
  const [deals, customers] = await Promise.all([
    db.deal.findMany({ where: { pipeline: p, ...dealScope(u) }, include: { customer: { select: { name: true } } }, orderBy: { updatedAt: "desc" } }),
    db.customer.findMany({ where: customerScope(u), select: { id: true, name: true }, orderBy: { name: "asc" }, take: 300 }),
  ]);
  const cols = [...cfg.stages.map((s) => ({ key: s as string, label: s as string })), { key: "LOST", label: cfg.lost }];
  return (
    <div className="space-y-4">
      <div><p className="label">Arraste o cliente de uma etapa para a próxima</p><h1>Funis</h1></div>
      <div className="flex flex-wrap gap-2">{(Object.keys(PIPELINES) as PipelineKey[]).map((k) => <Link key={k} href={`/funis?p=${k}`} className={`btn ${k === p ? "" : "btn-ghost"}`}>{PIPELINES[k].name}</Link>)}</div>
      {sp.ok && <p role="status" className="rounded-xl bg-green-50 text-ok p-3">{sp.ok}</p>}
      {sp.erro && <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-3">{sp.erro}</p>}
      <form action={criarNegocio} className="card flex flex-col sm:flex-row gap-2">
        <input type="hidden" name="pipeline" value={p} />
        <select name="customerId" required className="field" defaultValue=""><option value="" disabled>Cliente para iniciar negócio em {cfg.name}…</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <SubmitButton>Iniciar negócio</SubmitButton>
      </form>
      <Board key={p} cols={cols} move={moverNegocio} deals={deals.map((d) => ({ id: d.id, name: d.customer.name, stage: d.stage, closed: d.status !== "OPEN" }))} />
    </div>
  );
}
