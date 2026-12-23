import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { customerScope } from "@/lib/rbac";
import { SubmitButton } from "@/components/SubmitButton";

const ROLES = { BUYER: "Comprador", TENANT: "Inquilino", OWNER: "Proprietário", GUARANTOR: "Fiador", INVESTOR: "Investidor" } as const;
type Role = keyof typeof ROLES;
const roleKeys = Object.keys(ROLES) as [Role, ...Role[]];
const phone = z.string().transform((s) => s.replace(/\D/g, "")).pipe(z.string().min(10, "Telefone com DDD").max(13));
const base = {
  name: z.string().trim().min(2, "Nome muito curto").max(120),
  email: z.union([z.literal(""), z.string().trim().email("E-mail inválido").max(120)]),
  roles: z.array(z.enum(roleKeys)).min(1, "Escolha ao menos um papel"),
};
const criarSchema = z.object({ ...base, phone, origin: z.enum(["WhatsApp", "Balcão", "Indicação"]) });
const editarSchema = z.object({ id: z.string().uuid(), ...base });

function go(k: "ok" | "erro", m: string): never { redirect(`/clientes?${k}=${encodeURIComponent(m)}`); }
const msg = (e: z.ZodError) => e.issues[0]?.message ?? "Dados inválidos";
const data = (f: FormData) => ({ ...Object.fromEntries(f), roles: f.getAll("roles") });

async function mine(id: string) {
  const u = await requireUser();
  if (u.role === "ADMINISTRATIVE") go("erro", "Sem permissão");
  const c = await db.customer.findFirst({ where: { id, ...customerScope(u) } });
  if (!c) go("erro", "Cliente não encontrado");
  return { u, c };
}
async function criar(f: FormData) {
  "use server";
  const u = await requireUser();
  if (u.role === "ADMINISTRATIVE") go("erro", "Sem permissão");
  const p = criarSchema.safeParse(data(f));
  if (!p.success) go("erro", msg(p.error));
  const d = p.data;
  const c = await db.customer.create({ data: { name: d.name, email: d.email || null, origin: d.origin, roles: d.roles, agentId: u.id, teamId: u.teamId, phones: { create: { number: d.phone, addedById: u.id } } } });
  await db.auditLog.create({ data: { userId: u.id, action: "CLIENTE_CRIADO", entityId: c.id } });
  revalidatePath("/clientes");
  go("ok", "Cliente cadastrado");
}
async function editar(f: FormData) {
  "use server";
  const p = editarSchema.safeParse(data(f));
  if (!p.success) go("erro", msg(p.error));
  const { u, c } = await mine(p.data.id);
  await db.customer.update({ where: { id: c.id }, data: { name: p.data.name, email: p.data.email || null, roles: p.data.roles } });
  await db.auditLog.create({ data: { userId: u.id, action: "CLIENTE_EDITADO", entityId: c.id } });
  go("ok", "Cliente atualizado");
}
async function novoTelefone(f: FormData) {
  "use server";
  const p = z.object({ id: z.string().uuid(), phone }).safeParse(Object.fromEntries(f));
  if (!p.success) go("erro", msg(p.error));
  const { u, c } = await mine(p.data.id);
  await db.customerPhone.create({ data: { customerId: c.id, number: p.data.phone, addedById: u.id } });
  await db.auditLog.create({ data: { userId: u.id, action: "TELEFONE_ADICIONADO", entityId: c.id } });
  go("ok", "Novo telefone adicionado; os anteriores ficam no histórico");
}
async function excluir(f: FormData) {
  "use server";
  const id = z.string().uuid().parse(f.get("id"));
  const { u, c } = await mine(id);
  if (u.role !== "MASTER") go("erro", "Só o master pode excluir clientes");
  await db.customer.delete({ where: { id: c.id } });
  await db.auditLog.create({ data: { userId: u.id, action: "CLIENTE_EXCLUIDO", entityId: c.id } });
  go("ok", "Cliente excluído");
}

function Roles({ selected = [] as string[] }) {
  return (
    <div className="flex flex-wrap gap-3 text-sm sm:col-span-2">
      {roleKeys.map((k) => <label key={k} className="flex items-center gap-1"><input type="checkbox" name="roles" value={k} defaultChecked={selected.includes(k)} className="accent-orange-500" />{ROLES[k]}</label>)}
    </div>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser();
  const q = sp.q?.trim().slice(0, 80);
  const papel = sp.papel && sp.papel in ROLES ? (sp.papel as Role) : undefined;
  const list = await db.customer.findMany({
    where: { AND: [customerScope(user), q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { phones: { some: { number: { contains: q.replace(/\D/g, "") || q } } } }] } : {}, papel ? { roles: { has: papel } } : {}] },
    include: { phones: { orderBy: { createdAt: "desc" } }, agent: { select: { name: true } } },
    orderBy: { createdAt: "desc" }, take: 100,
  });
  const canEdit = user.role !== "ADMINISTRATIVE";
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Clientes</h1>
      {sp.ok && <p role="status" className="rounded-lg bg-green-50 text-green-800 p-3">{sp.ok}</p>}
      {sp.erro && <p role="alert" className="rounded-lg bg-red-50 text-red-700 p-3">{sp.erro}</p>}

      <form className="card flex flex-col sm:flex-row gap-2">
        <input className="field" name="q" defaultValue={q} placeholder="Buscar por nome ou telefone" />
        <select className="field sm:w-48" name="papel" defaultValue={papel ?? ""}><option value="">Todos os papéis</option>{roleKeys.map((k) => <option key={k} value={k}>{ROLES[k]}</option>)}</select>
        <button className="btn">Filtrar</button>
      </form>

      {canEdit && (
        <details className="card">
          <summary className="cursor-pointer font-medium text-accent">+ Novo cliente</summary>
          <form action={criar} className="grid gap-2 sm:grid-cols-2 mt-3">
            <input className="field" name="name" placeholder="Nome" required minLength={2} />
            <input className="field" name="phone" placeholder="Telefone com DDD" required pattern="[0-9 ()+\-]{10,20}" />
            <input className="field" name="email" type="email" placeholder="E-mail (opcional)" />
            <select className="field" name="origin"><option>WhatsApp</option><option>Balcão</option><option>Indicação</option></select>
            <Roles />
            <SubmitButton className="sm:col-span-2">Cadastrar cliente</SubmitButton>
          </form>
        </details>
      )}

      {list.length === 0 ? <p className="card text-gray-500">Nenhum cliente encontrado.</p> : list.map((c) => (
        <div key={c.id} className="card">
          <div className="flex flex-wrap justify-between gap-2">
            <div><p className="font-semibold">{c.name}</p><p className="text-sm text-gray-500">{c.origin} · corretor {c.agent.name}</p></div>
            <p className="font-mono">{c.phones[0]?.number}</p>
          </div>
          <div className="flex flex-wrap gap-1 mt-2">{c.roles.map((r) => <span key={r} className="text-xs rounded-full bg-sand text-ink px-2 py-0.5">{ROLES[r]}</span>)}</div>
          {canEdit && (
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-accent">Editar</summary>
              <form action={editar} className="grid gap-2 sm:grid-cols-2 mt-2">
                <input type="hidden" name="id" value={c.id} />
                <input className="field" name="name" defaultValue={c.name} required minLength={2} />
                <input className="field" name="email" type="email" defaultValue={c.email ?? ""} placeholder="E-mail" />
                <Roles selected={c.roles} />
                <SubmitButton className="sm:col-span-2">Salvar</SubmitButton>
              </form>
              <form action={novoTelefone} className="flex gap-2 mt-3">
                <input type="hidden" name="id" value={c.id} />
                <input className="field" name="phone" placeholder="Novo telefone com DDD" required />
                <SubmitButton className="btn-ghost">Adicionar</SubmitButton>
              </form>
              {c.phones.length > 1 && <p className="text-xs text-gray-500 mt-2">Anteriores: {c.phones.slice(1).map((p) => p.number).join(", ")}</p>}
              {user.role === "MASTER" && <form action={excluir} className="mt-3"><input type="hidden" name="id" value={c.id} /><SubmitButton className="btn-danger">Excluir cliente</SubmitButton></form>}
            </details>
          )}
        </div>
      ))}
    </div>
  );
}
