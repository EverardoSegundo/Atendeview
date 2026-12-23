import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dealScope } from "@/lib/rbac";
import { FOLLOWUP_DAYS, PIPELINES } from "@/lib/pipelines";
import { SubmitButton } from "@/components/SubmitButton";

async function registrar(f: FormData) {
  "use server";
  const u = await requireUser();
  const p = z.object({ id: z.string().uuid(), note: z.string().trim().max(500) }).safeParse(Object.fromEntries(f));
  if (!p.success) return;
  const t = await db.task.findFirst({ where: { id: p.data.id, done: false, deal: dealScope(u) }, include: { deal: true } });
  if (!t) return;
  await db.$transaction([
    db.task.updateMany({ where: { dealId: t.dealId, done: false }, data: { done: true } }),
    db.deal.update({ where: { id: t.dealId }, data: { lastActivityAt: new Date() } }),
    db.dealHistory.create({ data: { dealId: t.dealId, fromStage: t.deal.stage, toStage: t.deal.stage, userId: u.id, note: p.data.note || "Contato registrado" } }),
  ]);
  revalidatePath("/tarefas");
}

export default async function Page() {
  const u = await requireUser();
  if (u.role === "ADMINISTRATIVE") redirect("/clientes");
  const limite = new Date(Date.now() - FOLLOWUP_DAYS * 864e5);
  const parados = await db.deal.findMany({ where: { ...dealScope(u), status: "OPEN", lastActivityAt: { lt: limite }, tasks: { none: { done: false, kind: "FOLLOWUP" } } }, include: { customer: { select: { name: true } } } });
  if (parados.length) await db.task.createMany({ data: parados.map((d) => ({ dealId: d.id, kind: "FOLLOWUP", title: `Retornar para ${d.customer.name}: sem atividade há ${FOLLOWUP_DAYS}+ dias` })) });
  const tasks = await db.task.findMany({ where: { done: false, deal: dealScope(u) }, include: { deal: { include: { customer: { select: { name: true } }, agent: { select: { name: true } } } } }, orderBy: { createdAt: "asc" } });
  return (
    <div className="space-y-4">
      <div><p className="label">Clientes sem atividade há {FOLLOWUP_DAYS}+ dias</p><h1>Tarefas do dia</h1></div>
      {tasks.length === 0 ? <p className="card text-muted">Nenhum retorno pendente. 🎉</p> : tasks.map((t) => (
        <form key={t.id} action={registrar} className="card space-y-2">
          <input type="hidden" name="id" value={t.id} />
          <p className="font-bold">{t.title}</p>
          <p className="label">{PIPELINES[t.deal.pipeline].name} · {t.deal.stage}{u.role !== "AGENT" && ` · corretor ${t.deal.agent.name}`}</p>
          <div className="flex gap-2"><input name="note" className="field" maxLength={500} placeholder="O que foi combinado? (opcional)" /><SubmitButton>Registrar contato</SubmitButton></div>
        </form>
      ))}
    </div>
  );
}
