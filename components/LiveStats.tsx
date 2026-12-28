"use client";
import { useEffect, useRef, useState } from "react";
type S = { total: number; noMes: number; origens: { origin: string; count: number; pct: number }[]; equipe: { name: string; count: number }[]; negocios: { abertos: number; ganhos: number; perdidos: number }; at: string };

function Count({ to }: { to: number }) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now(), a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / 700, 1);
      setV(Math.round(a + (to - a) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{v}</>;
}

export function LiveStats() {
  const [s, setS] = useState<S | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let on = true;
    const load = async () => {
      try {
        const r = await fetch("/api/painel", { cache: "no-store" });
        if (r.status === 401) { location.href = "/login"; return; }
        if (!r.ok) throw new Error();
        const d: S = await r.json();
        if (on) { setS(d); setErro(""); }
      } catch { if (on) setErro("Não foi possível atualizar. Tentando de novo…"); }
    };
    load();
    const i = setInterval(load, 15000);
    return () => { on = false; clearInterval(i); };
  }, []);
  if (!s) return <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-24" />)}</div>;
  const cards: [string, number, string][] = [["Clientes no total", s.total, ""], ["Novos neste mês", s.noMes, ""], ["Negócios abertos", s.negocios.abertos, ""], ["Ganhos", s.negocios.ganhos, "text-ok"], ["Perdidos", s.negocios.perdidos, "text-red-700"]];
  return (
    <div className="space-y-4">
      <p className="label flex items-center gap-2"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-ok" /></span>ao vivo · atualizado às {new Date(s.at).toLocaleTimeString("pt-BR")}{erro && <span className="text-red-700"> · {erro}</span>}</p>
      <div className="grid gap-3 sm:grid-cols-3">{cards.map(([t, v, c]) => <div key={t} className="card"><p className="label">{t}</p><p className={`font-display text-4xl ${c}`}><Count to={v} /></p></div>)}</div>
      <div className="grid gap-3 md:grid-cols-2">
        <section className="card"><h2 className="text-2xl mb-2">Canais de chegada</h2>
          {s.origens.length === 0 ? <p className="text-muted">Sem clientes ainda.</p> : s.origens.map((o) => (
            <div key={o.origin} className="border-t border-line py-2"><p className="flex justify-between"><span className="font-bold">{o.origin}</span><span className="font-mono text-sm text-accent">{o.count} · {o.pct}%</span></p>
              <div className="mt-1 h-2 rounded-full bg-sand"><div className="h-2 rounded-full bg-accent transition-all duration-700 [animation:grow_.9s_ease-out]" style={{ width: `${o.pct}%` }} /></div></div>
          ))}</section>
        <section className="card"><h2 className="text-2xl mb-2">Equipe</h2>
          {s.equipe.length === 0 ? <p className="text-muted">Sem clientes ainda.</p> : s.equipe.map((c) => <p key={c.name} className="flex justify-between border-t border-line py-2"><span className="font-bold">{c.name}</span><span className="font-mono text-sm"><Count to={c.count} /> clientes</span></p>)}</section>
      </div>
    </div>
  );
}
