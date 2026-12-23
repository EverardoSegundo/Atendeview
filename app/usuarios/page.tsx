import { redirect } from "next/navigation";
import { z } from "zod";
import argon2 from "argon2";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { SubmitButton } from "@/components/SubmitButton";

const PERFIL = { MASTER: "Master", MANAGER: "Gestor", AGENT: "Corretor", ADMINISTRATIVE: "Administrativo" } as const;
const roles = Object.keys(PERFIL) as [keyof typeof PERFIL, ...(keyof typeof PERFIL)[]];
const team = z.union([z.literal(""), z.string().uuid()]);
function go(k: "ok" | "erro", m: string): never { redirect(`/usuarios?${k}=${encodeURIComponent(m)}`); }
async function master() { const u = await requireUser(); if (u.role !== "MASTER") redirect("/clientes"); return u; }
const msg = (e: z.ZodError) => e.issues[0]?.message ?? "Dados inválidos";

async function criar(f: FormData) {
  "use server";
  const me = await master();
  const p = z.object({
    name: z.string().trim().min(2, "Nome muito curto").max(120),
    email: z.string().trim().toLowerCase().email("E-mail inválido").max(120),
    role: z.enum(roles), teamId: team,
    password: z.string().min(12, "A senha precisa ter 12 caracteres ou mais").max(128),
  }).safeParse(Object.fromEntries(f));
  if (!p.success) go("erro", msg(p.error));
  const d = p.data;
  if (await db.user.findUnique({ where: { email: d.email } })) go("erro", "Já existe usuário com esse e-mail");
  const n = await db.user.create({ data: { name: d.name, email: d.email, role: d.role, teamId: d.teamId || null, passwordHash: await argon2.hash(d.password, { type: argon2.argon2id }) } });
  await db.auditLog.create({ data: { userId: me.id, action: "USUARIO_CRIADO", entityId: n.id } });
  go("ok", "Usuário criado");
}
async function alterar(f: FormData) {
  "use server";
  const me = await master();
  const p = z.object({ id: z.string().uuid(), role: z.enum(roles), teamId: team }).safeParse(Object.fromEntries(f));
  if (!p.success) go("erro", msg(p.error));
  if (p.data.id === me.id) go("erro", "Você não pode alterar o próprio acesso");
  const active = f.get("active") === "on";
  await db.user.update({ where: { id: p.data.id }, data: { role: p.data.role, teamId: p.data.teamId || null, active } });
  if (!active) await db.session.deleteMany({ where: { userId: p.data.id } });
  await db.auditLog.create({ data: { userId: me.id, action: active ? "USUARIO_ALTERADO" : "USUARIO_REVOGADO", entityId: p.data.id } });
  go("ok", active ? "Acesso atualizado" : "Acesso revogado na hora");
}
async function novaEquipe(f: FormData) {
  "use server";
  const me = await master();
  const p = z.string().trim().min(2, "Nome da equipe muito curto").max(60).safeParse(f.get("name"));
  if (!p.success) go("erro", msg(p.error));
  if (await db.team.findUnique({ where: { name: p.data } })) go("erro", "Essa equipe já existe");
  const t = await db.team.create({ data: { name: p.data } });
  await db.auditLog.create({ data: { userId: me.id, action: "EQUIPE_CRIADA", entityId: t.id } });
  go("ok", "Equipe criada");
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await master();
  const sp = await searchParams;
  const [users, teams] = await Promise.all([db.user.findMany({ orderBy: { name: "asc" }, include: { team: true } }), db.team.findMany({ orderBy: { name: "asc" } })]);
  const Roles = ({ v }: { v?: string }) => <select name="role" defaultValue={v ?? "AGENT"} className="field">{roles.map((r) => <option key={r} value={r}>{PERFIL[r]}</option>)}</select>;
  const Teams = ({ v }: { v?: string | null }) => <select name="teamId" defaultValue={v ?? ""} className="field"><option value="">Sem equipe</option>{teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>;
  return (
    <div className="space-y-6">
      <div><p className="label">Acessos e equipes</p><h1>Usuários</h1></div>
      {sp.ok && <p role="status" className="rounded-xl bg-green-50 text-ok p-3">{sp.ok}</p>}
      {sp.erro && <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-3">{sp.erro}</p>}
      <details className="card"><summary className="cursor-pointer font-bold text-accent">+ Novo usuário</summary>
        <form action={criar} className="grid gap-2 sm:grid-cols-2 mt-3">
          <input className="field" name="name" placeholder="Nome" required minLength={2} />
          <input className="field" name="email" type="email" placeholder="E-mail" required />
          <Roles /><Teams />
          <input className="field sm:col-span-2" name="password" type="password" placeholder="Senha inicial (12+ caracteres)" required minLength={12} autoComplete="new-password" />
          <SubmitButton className="sm:col-span-2">Criar usuário</SubmitButton>
        </form></details>
      <details className="card"><summary className="cursor-pointer font-bold text-accent">+ Nova equipe</summary>
        <form action={novaEquipe} className="flex gap-2 mt-3"><input className="field" name="name" placeholder="Ex.: Venda de imóveis" required /><SubmitButton>Criar</SubmitButton></form></details>
      {users.map((u) => (
        <form key={u.id} action={alterar} className="card grid gap-2 sm:grid-cols-[1fr_9rem_9rem_auto_auto] items-center">
          <input type="hidden" name="id" value={u.id} />
          <div><p className="font-bold">{u.name}{!u.active && <span className="label ml-2 text-red-700">revogado</span>}</p><p className="text-sm text-muted">{u.email}</p></div>
          <Roles v={u.role} /><Teams v={u.teamId} />
          <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="active" defaultChecked={u.active} className="accent-[#7d4608]" />Ativo</label>
          {u.id === me.id ? <span className="label">você</span> : <SubmitButton className="btn-ghost">Salvar</SubmitButton>}
        </form>
      ))}
    </div>
  );
}
