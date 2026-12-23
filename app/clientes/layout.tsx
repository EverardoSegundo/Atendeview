import { requireUser, logout } from "@/lib/auth";
import { Nav } from "@/components/Nav";
const PERFIL: Record<string, string> = { MASTER: "Master", MANAGER: "Gestor", AGENT: "Corretor", ADMINISTRATIVE: "Administrativo" };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  async function sair() { "use server"; await logout(); }
  const items = [
    ...(["MASTER", "MANAGER"].includes(u.role) ? [{ href: "/painel", label: "Painel" }] : []),
    ...(u.role !== "ADMINISTRATIVE" ? [{ href: "/funis", label: "Funis" }, { href: "/tarefas", label: "Tarefas" }] : []),
    { href: "/clientes", label: "Clientes" },
    ...(u.role === "MASTER" ? [{ href: "/usuarios", label: "Usuários" }] : []),
  ];
  return (
    <div className="md:flex min-h-screen">
      <aside className="md:w-60 md:min-h-screen border-b md:border-b-0 md:border-r border-line p-4 flex flex-col gap-4">
        <div className="font-display text-2xl">Atende<span className="text-accent">View</span> <span className="label">Ianny</span></div>
        <Nav items={items} />
        <div className="md:mt-auto text-sm border-t border-line pt-3">
          <p className="font-bold">{u.name}</p><p className="label">{PERFIL[u.role]}</p>
          <form action={sair}><button className="btn btn-ghost mt-2 w-full">Sair</button></form>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8 max-w-6xl">{children}</main>
    </div>
  );
}
