"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { Settings, User } from "@/lib/types";
import { Button } from "@/components/ui";

const NAV = [
  { href: "/app", label: "Tableau de bord", glyph: "◫" },
  { href: "/app/agenda", label: "Agenda", glyph: "▤" },
  { href: "/app/tasks", label: "Activités", glyph: "✓" },
  { href: "/app/goals", label: "Objectifs", glyph: "◎" },
  { href: "/app/charge", label: "Charge", glyph: "▮" },
  { href: "/app/bilan", label: "Bilan", glyph: "⌁" },
  { href: "/app/publications", label: "Publications", glyph: "↗" },
  { href: "/app/settings", label: "Réglages", glyph: "⚙" },
];

export function AppShell({
  user,
  children,
}: {
  user: User;
  settings: Settings;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const active =
          item.href === "/app"
            ? pathname === "/app"
            : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
              active
                ? "bg-lid-ink text-white"
                : "text-black/65 hover:bg-black/5 hover:text-black"
            }`}
          >
            <span className="w-4 text-center text-xs opacity-70">{item.glyph}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-black/10 bg-white/50 p-4 lg:flex">
        <div>
          <Link href="/app" className="mb-6 flex items-center gap-2 px-1">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lid-ink text-[11px] font-semibold text-white">
              LiD
            </span>
            <span className="text-sm font-semibold tracking-tight">LiD Agenda</span>
          </Link>
          {nav}
        </div>
        <div className="rounded-xl border border-black/10 bg-white/70 p-3">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-black/45">{user.email}</p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 w-full justify-start px-2"
            onClick={signOut}
            disabled={pending}
          >
            {pending ? "Déconnexion…" : "Se déconnecter"}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-black/10 bg-white/60 px-4 py-3 lg:hidden">
          <Link href="/app" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-lid-ink text-[10px] font-semibold text-white">
              LiD
            </span>
            <span className="text-sm font-semibold">Agenda</span>
          </Link>
          <button
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg border border-black/10 px-3 py-1.5 text-sm"
            aria-expanded={open}
          >
            {open ? "Fermer" : "Menu"}
          </button>
        </header>

        {open ? (
          <div className="border-b border-black/10 bg-white/80 p-3 lg:hidden">
            {nav}
            <Button
              variant="ghost"
              size="sm"
              className="mt-2 w-full justify-start"
              onClick={signOut}
              disabled={pending}
            >
              Se déconnecter
            </Button>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
