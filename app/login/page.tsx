import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  async function entrar(f: FormData) {
    "use server";
    const ok = await login(String(f.get("email")).toLowerCase().trim(), String(f.get("senha")));
    redirect(ok ? "/" : "/login?erro=1");
  }
  return (
    <div className="relative min-h-screen grid place-items-center p-4 overflow-hidden">
      <div aria-hidden className="absolute -top-24 -left-24 size-96 rounded-full bg-accent/30 blur-3xl [animation:float_14s_ease-in-out_infinite]" />
      <div aria-hidden className="absolute -bottom-32 -right-16 size-[28rem] rounded-full bg-edge/40 blur-3xl [animation:float_18s_ease-in-out_infinite_reverse]" />
      <div aria-hidden className="absolute top-1/3 right-1/4 size-60 rounded-full bg-ink/15 blur-3xl [animation:float_11s_ease-in-out_infinite]" />
      <div className="relative w-full max-w-md space-y-4 text-center [animation:rise_.6s_ease-out_both]">
        <h1 className="font-display text-5xl"><span className="shine">AtendeView</span></h1>
        <p className="text-muted">Central de atendimento, funis e documentos da imobiliária.</p>
        <LoginForm action={entrar} erro={Boolean((await searchParams).erro)} />
        <Link href="/privacidade" className="label hover:underline">Privacidade e LGPD</Link>
      </div>
    </div>
  );
}
