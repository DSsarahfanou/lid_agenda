"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Avatar, Button } from "@/components/ui";
import { BrandLink, LidLogo } from "@/components/Logo";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import { TaskForm } from "@/components/TaskForm";
import { api } from "@/lib/api";
import { todayISO } from "@/lib/format";
import type { Goal, Settings, User } from "@/lib/types";
import {
  IconCalendar,
  IconChart,
  IconCheck,
  IconClose,
  IconDashboard,
  IconGauge,
  IconGlobe,
  IconLogout,
  IconMenu,
  IconPlus,
  IconSettings,
  IconTarget,
} from "@/components/Icons";

type NavItem = {
  href: string;
  label: string;
  icon: (props: { size?: number }) => ReactNode;
};

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Pilotage",
    items: [
      { href: "/app", label: "Tableau de bord", icon: IconDashboard },
      { href: "/app/agenda", label: "Agenda", icon: IconCalendar },
    ],
  },
  {
    label: "Organisation",
    items: [
      { href: "/app/tasks", label: "Activités", icon: IconCheck },
      { href: "/app/goals", label: "Objectifs", icon: IconTarget },
    ],
  },
  {
    label: "Analyse",
    items: [
      { href: "/app/charge", label: "Charge", icon: IconGauge },
      { href: "/app/bilan", label: "Bilan", icon: IconChart },
    ],
  },
  {
    label: "Communauté",
    items: [{ href: "/app/publications", label: "Publications", icon: IconGlobe }],
  },
];

const BOTTOM_NAV: NavItem[] = [
  { href: "/app", label: "Accueil", icon: IconDashboard },
  { href: "/app/agenda", label: "Agenda", icon: IconCalendar },
  { href: "/app/tasks", label: "Activités", icon: IconCheck },
  { href: "/app/goals", label: "Objectifs", icon: IconTarget },
];

function isActive(pathname: string, href: string) {
  return href === "/app" ? pathname === "/app" : pathname.startsWith(href);
}

export function AppShell({
  user,
  settings,
  children,
}: {
  user: User;
  settings: Settings;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const confirm = useConfirm();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [goals, setGoals] = useState<Goal[]>([]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const openQuickAdd = useCallback(async () => {
    setQuickOpen(true);
    try {
      const response = await api<{ data: Goal[] }>("/goals");
      setGoals(response.data);
    } catch {
      setGoals([]);
    }
  }, []);

  async function signOut() {
    const accepted = await confirm({
      title: "Se déconnecter ?",
      message: "Vous devrez saisir vos identifiants pour revenir.",
      confirmLabel: "Se déconnecter",
    });
    if (!accepted) return;
    setPending(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.replace("/login");
    router.refresh();
  }

  function navLink(item: NavItem, compact = false) {
    const active = isActive(pathname, item.href);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
          active
            ? "bg-lid-blue text-white shadow-sm shadow-lid-blue/20"
            : "text-lid-ink/70 hover:bg-lid-blue-soft hover:text-lid-blue"
        } ${
          compact
            ? "flex-col justify-center gap-0.5 rounded-none px-0 py-2 text-[10px]"
            : ""
        }`}
      >
        <Icon size={compact ? 20 : 18} />
        <span>{item.label}</span>
      </Link>
    );
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-1">
        <BrandLink href="/app" />
      </div>

      <Button
        className="mt-6 w-full justify-start"
        onClick={() => void openQuickAdd()}
      >
        <IconPlus size={17} />
        Nouvelle activité
      </Button>

      <nav className="mt-6 flex flex-1 flex-col gap-5 overflow-y-auto pb-4">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-lid-muted/80">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => navLink(item))}
            </div>
          </div>
        ))}
        <div>
          <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-lid-muted/80">
            Compte
          </p>
          <div className="flex flex-col gap-0.5">
            {navLink({ href: "/app/settings", label: "Réglages", icon: IconSettings })}
          </div>
        </div>
      </nav>

      <div className="mt-auto rounded-xl border border-lid-ink/10 bg-white/70 p-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={user.name} src={user.avatar_url} size={34} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-[11px] text-lid-muted">{user.email}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5">
          <Link
            href="/app/settings"
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md bg-lid-ink/[0.04] text-[11px] font-semibold text-lid-ink/70 transition-colors hover:bg-lid-ink/[0.08]"
          >
            <IconSettings size={14} />
            Compte
          </Link>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-lid-muted"
            onClick={signOut}
            disabled={pending}
            aria-label="Se déconnecter"
            title="Se déconnecter"
          >
            <IconLogout size={15} />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-1">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-lid-ink/10 bg-lid-cream/80 p-4 backdrop-blur lg:block">
        {sidebar}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="lid-no-print sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-lid-ink/10 bg-lid-paper/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Link href="/app" className="flex items-center gap-2">
            <LidLogo height={30} />
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void openQuickAdd()}
              className="grid h-9 w-9 place-items-center rounded-lg bg-lid-blue text-white shadow-sm"
              aria-label="Nouvelle activité"
            >
              <IconPlus size={18} />
            </button>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-lg border border-lid-ink/12 bg-white text-lid-ink"
              aria-label="Ouvrir le menu"
              aria-expanded={open}
            >
              <IconMenu size={19} />
            </button>
          </div>
        </header>

        {open ? (
          <div className="lid-no-print fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-lid-ink/45 backdrop-blur-[2px]"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div className="lid-fade absolute inset-y-0 right-0 flex w-[86%] max-w-xs flex-col overflow-y-auto bg-lid-cream p-4 shadow-2xl">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-lg text-lid-muted hover:bg-lid-ink/5"
                aria-label="Fermer le menu"
              >
                <IconClose size={20} />
              </button>
              <div className="flex-1">{sidebar}</div>
            </div>
          </div>
        ) : null}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          {children}
        </main>

        <footer className="lid-no-print hidden border-t border-lid-ink/5 px-6 py-4 text-[11px] text-lid-muted/70 lg:block">
          LiD Agenda · Leader, investis pour le Développement — Bien planifier
          chaque journée, mieux réussir son année.
        </footer>

        <nav className="lid-no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-lid-ink/10 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          {BOTTOM_NAV.map((item) => navLink(item, true))}
        </nav>
      </div>

      <TaskForm
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onSaved={() => {
          toast.success("Activité créée.");
          window.dispatchEvent(new Event("lid:data-changed"));
          router.refresh();
        }}
        goals={goals}
        settings={settings}
        defaultDate={todayISO()}
      />
    </div>
  );
}
