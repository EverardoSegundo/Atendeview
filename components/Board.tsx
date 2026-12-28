"use client";
import { useState, useTransition } from "react";
type D = { id: string; name: string; stage: string; closed: boolean };
type Col = { key: string; label: string };
export function Board({ cols, deals, move }: { cols: Col[]; deals: D[]; move: (id: string, stage: string, reason?: string) => Promise<string | void> }) {
  const [items, setItems] = useState(deals);
  const [msg, setMsg] = useState("");
  const [over, setOver] = useState("");
  const [pending, start] = useTransition();
  function go(id: string, stage: string) {
    const d = items.find((x) => x.id === id);
    if (!d || d.closed || d.stage === stage) return;
    let reason: string | undefined;
    if (stage === "LOST") { reason = prompt("Motivo da perda (obrigatório):")?.trim(); if (!reason) return; }
    const prev = items;
    setItems(items.map((x) => (x.id === id ? { ...x, stage } : x)));
    start(async () => { const err = await move(id, stage, reason); if (err) { setItems(prev); setMsg(err); } else setMsg(""); });
  }
  return (
    <div className={pending ? "opacity-70" : ""}>
      {msg && <p role="alert" className="rounded-xl bg-red-50 text-red-700 p-2 mb-2">{msg}</p>}
      <div className="flex gap-3 overflow-x-auto pb-3">
        {cols.map((c) => (
          <div key={c.key} onDragOver={(e) => { e.preventDefault(); setOver(c.key); }} onDragLeave={() => setOver("")} onDrop={(e) => { setOver(""); go(e.dataTransfer.getData("id"), c.key); }} className={`card min-w-60 w-60 shrink-0 space-y-2 bg-sand transition ${over === c.key ? "ring-2 ring-accent scale-[1.02]" : ""}`}>
            <p className="label">{c.label} · {items.filter((d) => d.stage === c.key).length}</p>
            {items.filter((d) => d.stage === c.key).map((d) => (
              <div key={d.id} draggable={!d.closed} onDragStart={(e) => e.dataTransfer.setData("id", d.id)} className="pop rounded-xl border border-line bg-card p-2 cursor-grab active:cursor-grabbing hover:shadow-md transition">
                <p className="font-bold text-sm">{d.name}</p>
                {!d.closed && <select aria-label="Mover para" value="" onChange={(e) => go(d.id, e.target.value)} className="field mt-1 text-xs py-1"><option value="">Mover para…</option>{cols.filter((x) => x.key !== d.stage).map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
