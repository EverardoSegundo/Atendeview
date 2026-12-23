import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import { SubmitButton } from "@/components/SubmitButton";
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  async function entrar(f: FormData) {
    "use server";
    const ok = await login(String(f.get("email")).toLowerCase().trim(), String(f.get("senha")));
    redirect(ok ? "/" : "/login?erro=1");
  }
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <div className="w-full max-w-md space-y-4 text-center">
        <h1 className="font-display">Atende<span className="text-accent">View</span> <span className="label">Ianny Imóveis</span></h1>
        <p className="text-muted">Central de atendimento, funis e documentos da imobiliária.</p>
        <form action={entrar} className="card space-y-3 text-left p-6">
          <h2 className="text-2xl">Entrar na sua conta</h2>
          {(await searchParams).erro && <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-2 text-sm">E-mail ou senha inválidos, ou acesso bloqueado por 15 minutos.</p>}
          <label className="label">E-mail<input className="field mt-1 normal-case" name="email" type="email" required autoComplete="username" /></label>
          <label className="label">Senha<input className="field mt-1 normal-case" name="senha" type="password" required autoComplete="current-password" /></label>
          <SubmitButton className="w-full">Entrar</SubmitButton>
        </form>
        <Link href="/privacidade" className="label hover:underline">Privacidade e LGPD</Link>
      </div>
    </div>
  );
}
