"use client";
import { useState } from "react";
import { SubmitButton } from "./SubmitButton";
export function LoginForm({ action, erro }: { action: (f: FormData) => Promise<void>; erro: boolean }) {
  const [ver, setVer] = useState(false);
  return (
    <form action={action} className={`card space-y-3 text-left p-6 backdrop-blur bg-card/80 ${erro ? "[animation:shake_.4s]" : ""}`}>
      <h2 className="text-2xl">Entrar na sua conta</h2>
      {erro && <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-2 text-sm">E-mail ou senha inválidos, ou acesso bloqueado por 15 minutos.</p>}
      <label className="label block">E-mail<input className="field mt-1 normal-case focus:shadow-[0_0_0_4px_rgb(197_129_66/.25)] transition" name="email" type="email" required autoComplete="username" /></label>
      <label className="label block">Senha
        <span className="relative block"><input className="field mt-1 normal-case pr-20 focus:shadow-[0_0_0_4px_rgb(197_129_66/.25)] transition" name="senha" type={ver ? "text" : "password"} required autoComplete="current-password" />
          <button type="button" onClick={() => setVer(!ver)} className="absolute right-3 top-1/2 label text-accent hover:underline">{ver ? "ocultar" : "mostrar"}</button></span>
      </label>
      <SubmitButton className="w-full">Entrar</SubmitButton>
    </form>
  );
}
