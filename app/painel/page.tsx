import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { LiveStats } from "@/components/LiveStats";
export default async function Page() {
  const u = await requireUser();
  if (!["MASTER", "MANAGER"].includes(u.role)) redirect("/clientes");
  return (
    <div className="space-y-6">
      <div><p className="label">Visão {u.role === "MASTER" ? "master" : "do gestor"}</p><h1>Painel da gestão</h1></div>
      <LiveStats />
    </div>
  );
}
