"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { customerScope, dealScope } from "@/lib/rbac";
import { PIPELINES, type PipelineKey } from "@/lib/pipelines";

const keys = Object.keys(PIPELINES) as [PipelineKey, ...PipelineKey[]];

export async function criarNegocio(f: FormData) {
  const u = await requireUser();
  const back = (k: string, m: string): never => redirect(`/funis?p=${f.get("pipeline")}&${k}=${encodeURIComponent(m)}`);
  if (u.role === "ADMINISTRATIVE") back("erro", "Sem permissão");
  const p = z.object({ customerId: z.string().uuid("Escolha um cliente"), pipeline: z.enum(keys) }).safeParse(Object.fromEntries(f));
  if (!p.success) return back("erro", p.error.issues[0]?.message ?? "Dados inválidos");
  const c = await db.customer.findFirst({ where: { id: p.data.customerId, ...customerScope(u) } });
  if (!c) return back("erro", "Cliente não encontrado");
  const open = await db.deal.findFirst({ where: { customerId: c.id, pipeline: p.data.pipeline, status: "OPEN" } });
  if (open) return back("erro", "Esse cliente já tem negócio aberto neste funil");
  const stage = PIPELINES[p.data.pipeline].stages[0];
  await db.deal.create({ data: { customerId: c.id, pipeline: p.data.pipeline, stage, agentId: u.id, teamId: u.teamId, history: { create: { toStage: stage, userId: u.id, note: "Negócio criado" } } } });
  return back("ok", "Negócio criado");
}

export async function moverNegocio(id: string, stage: string, reason?: string): Promise<string | void> {
  const u = await requireUser();
  if (!z.string().uuid().safeParse(id).success) return "Negócio inválido";
  const d = await db.deal.findFirst({ where: { id, ...dealScope(u) } });
  if (!d) return "Negócio não encontrado";
  if (d.status !== "OPEN") return "Negócio já encerrado";
  const cfg = PIPELINES[d.pipeline];
  const lost = stage === "LOST";
  if (!lost && !(cfg.stages as readonly string[]).includes(stage)) return "Etapa inválida";
  if (lost && !(reason && reason.trim().length >= 3)) return "Informe o motivo da perda";
  const won = !lost && stage === cfg.stages[cfg.stages.length - 1];
  await db.$transaction([
    db.deal.update({ where: { id }, data: { stage, status: lost ? "LOST" : won ? "WON" : "OPEN", lostReason: lost ? reason!.trim().slice(0, 300) : null, lastActivityAt: new Date() } }),
    db.dealHistory.create({ data: { dealId: id, fromStage: d.stage, toStage: stage, userId: u.id, note: lost ? `Perdido: ${reason!.trim().slice(0, 300)}` : null } }),
    db.task.updateMany({ where: { dealId: id, done: false }, data: { done: true } }),
  ]);
  revalidatePath("/funis");
}
