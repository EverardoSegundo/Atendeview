import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
export default async function P() {
  const u = await requireUser();
  redirect(["MASTER", "MANAGER"].includes(u.role) ? "/painel" : "/clientes");
}
