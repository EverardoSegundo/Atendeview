"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function Nav({ items }: { items: { href: string; label: string }[] }) {
  const p = usePathname();
  return (
    <nav className="flex md:flex-col gap-1 overflow-x-auto">
      {items.map((i) => (
        <Link key={i.href} href={i.href} className={`rounded-xl px-3 py-2 font-bold whitespace-nowrap transition md:hover:translate-x-1 ${p.startsWith(i.href) ? "bg-sand border border-dashed border-edge text-accent" : "text-muted hover:bg-sand"}`}>{i.label}</Link>
      ))}
    </nav>
  );
}
