import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { customerScope } from "@/lib/rbac";
import { SubmitButton } from "@/components/SubmitButton";
import { isStale, lostReasonError } from "@/lib/funnel";

const funnels = { RENTAL: "Locação", PROPERTY_SALE: "Venda de imóveis", LAND_SALE: "Venda de lotes", ACQUISITION: "Captação" } as const;
const schema = z.object({ title: z.string().trim().min(2).max(160), customerId: z.string().uuid(), funnel: z.enum(["RENTAL", "PROPERTY_SALE", "LAND_SALE", "ACQUISITION"]) });
const moveSchema = z.object({ id: z.string().uuid(), stageId: z.string().uuid(), status: z.enum(["OPEN", "WON", "LOST"]), lostReason: z.string().trim().max(300).optional() });
function fail(message: string): never { redirect(`/funis?erro=${encodeURIComponent(message)}`); }
const dealScope = (u: { id: string; role: string; teamId: string | null }) => u.role === "MASTER" ? {} : u.role === "MANAGER" ? { teamId: u.teamId ?? "nenhuma" } : { agentId: u.id };

export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  const user = await requireUser();
  if (user.role === "ADMINISTRATIVE") redirect("/clientes");
  const [customers, stages, deals, sp] = await Promise.all([
    db.customer.findMany({ where: customerScope(user), select: { id: true, name: true }, orderBy: { name: "asc" }, take: 300 }),
    db.funnelStage.findMany({ orderBy: [{ funnel: "asc" }, { position: "asc" }] }),
    db.deal.findMany({ where: dealScope(user), include: { customer: { select: { id: true, name: true } }, agent: { select: { name: true } }, stage: true, histories: { include: { fromStage: { select: { name: true } }, toStage: { select: { name: true } } }, orderBy: { changedAt: "desc" }, take: 5 } }, orderBy: { lastActivityAt: "desc" }, take: 300 }),
    searchParams,
  ]);
  async function create(form: FormData) {
    "use server";
    const u = await requireUser(); if (u.role === "ADMINISTRATIVE") redirect("/clientes");
    const p = schema.safeParse(Object.fromEntries(form)); if (!p.success) fail(p.error.issues[0]?.message ?? "Dados inválidos");
    const d = p.data;
    const customer = await db.customer.findFirst({ where: { id: d.customerId, ...customerScope(u) }, select: { id: true } });
    const first = await db.funnelStage.findFirst({ where: { funnel: d.funnel }, orderBy: { position: "asc" } });
    if (!customer || !first) fail("Cliente ou etapa inicial indisponível");
    const deal = await db.deal.create({ data: { title: d.title, funnel: d.funnel, customerId: customer.id, agentId: u.id, teamId: u.teamId, stageId: first.id, histories: { create: { toStageId: first.id, changedById: u.id, note: "Negócio criado" } } } });
    await db.auditLog.create({ data: { userId: u.id, action: "NEGOCIO_CRIADO", entityId: deal.id } });
    revalidatePath("/funis"); redirect("/funis?ok=Negócio%20criado");
  }
  async function move(form: FormData) {
    "use server";
    const u = await requireUser(); if (u.role === "ADMINISTRATIVE") redirect("/clientes");
    const p = moveSchema.safeParse(Object.fromEntries(form)); if (!p.success) fail(p.error.issues[0]?.message ?? "Dados inválidos");
    const d = p.data;
    const reasonError = lostReasonError(d.status, d.lostReason); if (reasonError) fail(reasonError);
    const deal = await db.deal.findFirst({ where: { id: d.id, ...dealScope(u) } });
    const stage = await db.funnelStage.findFirst({ where: { id: d.stageId, funnel: deal?.funnel } });
    if (!deal || !stage) fail("Negócio ou etapa não encontrado");
    await db.$transaction(async (tx) => {
      await tx.dealStageHistory.create({ data: { dealId: deal.id, fromStageId: deal.stageId, toStageId: stage.id, changedById: u.id, note: d.status === "LOST" ? `Perdido: ${d.lostReason}` : d.status === "WON" ? "Negócio ganho" : null } });
      await tx.deal.update({ where: { id: deal.id }, data: { stageId: stage.id, status: d.status, lostReason: d.status === "LOST" ? d.lostReason!.trim() : null, lastActivityAt: new Date() } });
      await tx.auditLog.create({ data: { userId: u.id, action: d.status === "LOST" ? "NEGOCIO_PERDIDO" : d.status === "WON" ? "NEGOCIO_GANHO" : "NEGOCIO_ETAPA_ALTERADA", entityId: deal.id } });
    });
    revalidatePath("/funis"); redirect("/funis?ok=Negócio%20atualizado");
  }
  const now = new Date();
  const returns = deals.filter(d => d.status === "OPEN" && isStale(d.lastActivityAt, now));
  return <section className="space-y-5"><div><h1 className="text-2xl font-bold">Funis</h1><p className="text-sm text-gray-600 mt-1">Locação, vendas e captação. Atualize a etapa ou registre ganho e perda.</p></div>
    {sp.erro && <p role="alert" className="rounded-lg bg-red-50 text-red-700 p-3">{sp.erro}</p>}{sp.ok && <p role="status" className="rounded-lg bg-green-50 text-green-800 p-3">{sp.ok}</p>}
    <details className="card"><summary className="cursor-pointer font-medium text-orange-700">+ Novo negócio</summary><form action={create} className="grid gap-2 sm:grid-cols-3 mt-3"><input className="field" name="title" placeholder="Título do negócio" required minLength={2}/><select className="field" name="customerId" required defaultValue=""><option value="" disabled>Selecione cliente</option>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><select className="field" name="funnel" defaultValue="RENTAL">{Object.entries(funnels).map(([key,label])=><option value={key} key={key}>{label}</option>)}</select><SubmitButton className="sm:col-span-3">Criar negócio</SubmitButton></form>{customers.length===0&&<p className="text-sm text-gray-500 mt-2">Cadastre um cliente antes de abrir um negócio.</p>}</details>
    {returns.length>0&&<aside className="card border-amber-200 bg-amber-50"><h2 className="font-semibold text-amber-900">Retornos de hoje · sem atividade há 7+ dias</h2><ul className="mt-2 space-y-1 text-sm">{returns.map(d=><li key={d.id}>{d.customer.name} — {d.title} ({d.stage.name})</li>)}</ul></aside>}
    <div className="space-y-6">{Object.entries(funnels).map(([key,label])=>{const funnelStages=stages.filter(s=>s.funnel===key);return <section key={key}><h2 className="text-lg font-semibold mb-2">{label}</h2><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{funnelStages.map(stage=><div key={stage.id} className="rounded-xl border border-orange-100 bg-orange-50/50 p-3"><h3 className="font-medium text-orange-800">{stage.position+1}. {stage.name}</h3><div className="mt-2 space-y-2">{deals.filter(d=>d.funnel===key&&d.status==="OPEN"&&d.stageId===stage.id).map(d=><article key={d.id} className="card p-3"><p className="font-medium">{d.title}</p><p className="text-sm text-gray-600">{d.customer.name} · {d.agent.name}</p><form action={move} className="mt-2 space-y-2"><input type="hidden" name="id" value={d.id}/><select className="field text-sm" name="stageId" defaultValue={d.stageId} aria-label={`Etapa de ${d.title}`}>{funnelStages.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select><select className="field text-sm" name="status" defaultValue="OPEN"><option value="OPEN">Em andamento</option><option value="WON">Ganho</option><option value="LOST">Perdido</option></select><input className="field text-sm" name="lostReason" placeholder="Motivo obrigatório se perdido" maxLength={300}/><SubmitButton className="btn-ghost w-full">Salvar alteração</SubmitButton></form></article>)}</div></div>)}</div></section>})}</div>
  </section>;
}
