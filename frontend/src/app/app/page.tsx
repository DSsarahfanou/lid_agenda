"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  ProgressBar,
  SectionTitle,
  Spinner,
  Stat,
} from "@/components/ui";
import { api } from "@/lib/api";
import {
  addDaysISO,
  formatDate,
  minutesToHours,
  relativeDayLabel,
  todayISO,
} from "@/lib/format";
import {
  QUADRANTS,
  quadrantOf,
  type Alert,
  type ChargeResult,
  type Goal,
  type Task,
} from "@/lib/types";
import {
  IconArrowRight,
  IconBell,
  IconCalendar,
  IconCheck,
  IconClock,
  IconGauge,
  IconPlus,
  IconTarget,
} from "@/components/Icons";

export default function DashboardPage() {
  const today = todayISO();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [charge, setCharge] = useState<ChargeResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const from = addDaysISO(today, -7);
      const to = addDaysISO(today, 21);
      const [tasksResponse, goalsResponse, alertsResponse, chargeResponse] =
        await Promise.all([
          api<{ data: Task[] }>(`/tasks?from=${from}&to=${to}`),
          api<{ data: Goal[] }>("/goals"),
          api<{ data: Alert[] }>("/alerts"),
          api<ChargeResult>(`/charge?from=${today}&to=${addDaysISO(today, 6)}`),
        ]);
      setTasks(tasksResponse.data);
      setGoals(goalsResponse.data);
      setAlerts(alertsResponse.data.filter((alert) => !alert.read_at));
      setCharge(chargeResponse);
    } catch {
      setError("Impossible de charger votre espace. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const handler = () => void load();
    window.addEventListener("lid:data-changed", handler);
    return () => window.removeEventListener("lid:data-changed", handler);
  }, [load]);

  const todayTasks = useMemo(
    () => tasks.filter((task) => task.date === today && !task.unplanned),
    [tasks, today],
  );
  const upcoming = useMemo(
    () =>
      tasks
        .filter(
          (task) =>
            task.date &&
            task.date > today &&
            task.date <= addDaysISO(today, 7) &&
            !task.unplanned,
        )
        .slice(0, 6),
    [tasks, today],
  );
  const overdue = useMemo(
    () =>
      tasks.filter(
        (task) =>
          task.date &&
          task.date < today &&
          (task.result === "todo" || task.result === "progress"),
      ),
    [tasks, today],
  );
  const doneToday = todayTasks.filter((task) => task.result === "done").length;
  const todayProgress = todayTasks.length
    ? Math.round((doneToday / todayTasks.length) * 100)
    : 0;

  const quadrantCounts = useMemo(() => {
    const counts: Record<string, number> = { IU: 0, IpU: 0, pIU: 0, pIpU: 0 };
    for (const task of todayTasks) counts[quadrantOf(task)] += 1;
    return counts;
  }, [todayTasks]);

  const topGoals = goals.slice(0, 3);
  const ratio =
    charge?.capacity && charge.capacity > 0
      ? Math.round((charge.total / charge.capacity) * 100)
      : null;
  const ratioColor =
    ratio === null
      ? "#0a3a9a"
      : ratio > 100
        ? "#c62828"
        : ratio > 85
          ? "#b87d00"
          : "#178a53";

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setFormOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={relativeDayLabel(today)}
        title="Votre journée, en un regard"
        subtitle="Priorités, charge réelle et objectifs : tout ce qu'il faut pour décider maintenant."
        actions={
          <>
            <Link href="/app/agenda">
              <Button variant="secondary">
                <IconCalendar size={16} />
                Ouvrir l&apos;agenda
              </Button>
            </Link>
            <Button onClick={openCreate}>
              <IconPlus size={16} />
              Nouvelle activité
            </Button>
          </>
        }
      />

      {loading ? <Spinner label="Préparation de votre journée…" /> : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      {!loading && !error ? (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Aujourd'hui"
              value={todayTasks.length}
              hint={`${doneToday} terminée${doneToday > 1 ? "s" : ""} · ${overdue.length} en retard`}
              color="#0a3a9a"
              icon={<IconCalendar size={15} />}
            />
            <Stat
              label="Charge 7 jours"
              value={charge ? minutesToHours(charge.total) : "—"}
              hint={
                charge?.capacity != null
                  ? `${ratio ?? 0} % de ${minutesToHours(charge.capacity)}`
                  : "Capacité non renseignée"
              }
              color={ratioColor}
              icon={<IconGauge size={15} />}
            />
            <Stat
              label="Réalisées"
              value={tasks.filter((task) => task.result === "done").length}
              hint="Sur les 4 dernières semaines"
              color="#178a53"
              icon={<IconCheck size={15} />}
            />
            <Stat
              label="Alertes"
              value={alerts.length}
              hint="Publications à consulter"
              color="#b87d00"
              icon={<IconBell size={15} />}
            />
          </section>

          <section className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
            <Card className="relative overflow-hidden p-5">
              <div
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-[0.08]"
                style={{ backgroundColor: "#0a3a9a" }}
              />
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-lid-blue">
                    Progression du jour
                  </p>
                  <p className="mt-1 font-display text-3xl font-semibold">
                    {todayProgress}%
                  </p>
                  <p className="mt-1 text-sm text-lid-muted">
                    {todayTasks.length === 0
                      ? "Aucune activité planifiée : profitez-en pour anticiper."
                      : `${doneToday} sur ${todayTasks.length} activité${todayTasks.length > 1 ? "s" : ""} terminée${doneToday > 1 ? "s" : ""}.`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-[0.1em] text-lid-muted">
                      Objectifs suivis
                    </p>
                    <p className="font-display text-2xl font-semibold">
                      {goals.length}
                    </p>
                  </div>
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-lid-blue-soft text-lid-blue">
                    <IconTarget size={22} />
                  </span>
                </div>
              </div>
              <ProgressBar
                value={todayProgress}
                color="#0a3a9a"
                className="mt-4 h-2"
              />
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {QUADRANTS.map((quadrant) => (
                  <div
                    key={quadrant.key}
                    className="rounded-lg border border-lid-ink/8 bg-white/70 px-2.5 py-2"
                    style={{ borderTop: `2px solid ${quadrant.color}` }}
                  >
                    <p className="truncate text-[10px] font-semibold uppercase tracking-[0.08em] text-lid-muted">
                      {quadrant.short}
                    </p>
                    <p className="mt-0.5 font-display text-lg font-semibold tabular-nums">
                      {quadrantCounts[quadrant.key]}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <SectionTitle
                title="Charge de la semaine"
                action={
                  <Link
                    href="/app/charge"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-lid-blue hover:underline"
                  >
                    Détail
                    <IconArrowRight size={13} />
                  </Link>
                }
              />
              <div className="flex items-end justify-between gap-3">
                <p
                  className="font-display text-3xl font-semibold tabular-nums"
                  style={{ color: ratioColor }}
                >
                  {ratio !== null ? `${ratio}%` : "—"}
                </p>
                <p className="text-right text-xs leading-relaxed text-lid-muted">
                  {charge ? minutesToHours(charge.total) : "—"} engagées
                  <br />
                  {charge?.capacity != null
                    ? `${minutesToHours(charge.capacity)} disponibles`
                    : "Capacité à définir"}
                </p>
              </div>
              <ProgressBar value={ratio ?? 0} color={ratioColor} className="mt-3 h-2.5" />
              <div className="mt-4 flex flex-col gap-2 border-t border-lid-ink/8 pt-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-lid-muted">Dépassement</span>
                  <span className="font-semibold">
                    {charge?.excess != null ? minutesToHours(charge.excess) : "Aucun"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-lid-muted">Sans durée estimée</span>
                  <span className="font-semibold">{charge?.missing ?? 0}</span>
                </div>
              </div>
            </Card>
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
            <div className="flex flex-col gap-5">
              <Card className="p-4 sm:p-5">
                <SectionTitle
                  title="Aujourd'hui"
                  action={
                    <Link
                      href="/app/tasks"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-lid-blue hover:underline"
                    >
                      Toutes les activités
                      <IconArrowRight size={13} />
                    </Link>
                  }
                />
                {todayTasks.length === 0 ? (
                  <EmptyState
                    icon="☀"
                    title="Aucune activité aujourd'hui"
                    action={
                      <Button size="sm" onClick={openCreate}>
                        <IconPlus size={14} />
                        Ajouter une priorité
                      </Button>
                    }
                  >
                    Une journée vide est une page blanche : choisissez la
                    première chose qui compte.
                  </EmptyState>
                ) : (
                  <div className="flex flex-col gap-2">
                    {todayTasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        goals={goals}
                        onEdit={openEdit}
                        onChanged={load}
                      />
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-4 sm:p-5">
                <SectionTitle
                  title="À venir cette semaine"
                  action={
                    <Link
                      href="/app/agenda"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-lid-blue hover:underline"
                    >
                      Agenda
                      <IconArrowRight size={13} />
                    </Link>
                  }
                />
                {upcoming.length === 0 ? (
                  <EmptyState title="Rien de prévu cette semaine">
                    C&apos;est le moment de planifier ce qui compte.
                  </EmptyState>
                ) : (
                  <ul className="divide-y divide-lid-ink/6">
                    {upcoming.map((task) => {
                      const quadrant = QUADRANTS.find(
                        (item) => item.key === quadrantOf(task),
                      )!;
                      return (
                        <li key={task.id}>
                          <button
                            type="button"
                            onClick={() => openEdit(task)}
                            className="flex w-full items-center gap-3 py-2.5 text-left transition-colors hover:bg-lid-blue-soft/30"
                          >
                            <span
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: quadrant.color }}
                            />
                            <span className="w-20 shrink-0 text-xs font-medium text-lid-muted">
                              {formatDate(task.date)}
                            </span>
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">
                              {task.title}
                            </span>
                            <span className="flex shrink-0 items-center gap-1 text-[11px] text-lid-muted">
                              <IconClock size={11} />
                              {task.time ?? "Journée"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>

            <div className="flex flex-col gap-5">
              <Card className="p-4 sm:p-5">
                <SectionTitle
                  title="Objectifs"
                  action={
                    <Link
                      href="/app/goals"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-lid-blue hover:underline"
                    >
                      Gérer
                      <IconArrowRight size={13} />
                    </Link>
                  }
                />
                {topGoals.length === 0 ? (
                  <EmptyState title="Aucun objectif défini">
                    Donnez une direction à vos journées.
                  </EmptyState>
                ) : (
                  <ul className="flex flex-col gap-3.5">
                    {topGoals.map((goal) => (
                      <li key={goal.id}>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="min-w-0 truncate text-sm font-medium">
                            {goal.title}
                          </span>
                          <span className="text-xs font-semibold tabular-nums text-lid-blue">
                            {goal.computed_progress}%
                          </span>
                        </div>
                        <ProgressBar
                          value={goal.computed_progress}
                          color="#0a3a9a"
                          className="mt-1.5"
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-4 sm:p-5">
                <SectionTitle
                  title="Alertes"
                  action={
                    <Link
                      href="/app/publications"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-lid-blue hover:underline"
                    >
                      Publications
                      <IconArrowRight size={13} />
                    </Link>
                  }
                />
                {alerts.length === 0 ? (
                  <EmptyState title="Aucune alerte" icon="✓">
                    Vous êtes à jour.
                  </EmptyState>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {alerts.slice(0, 5).map((alert) => (
                      <li
                        key={alert.id}
                        className="rounded-lg border border-lid-ink/8 bg-white/70 px-3 py-2 text-sm leading-snug"
                      >
                        {alert.text}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              {overdue.length > 0 ? (
                <Card className="border-lid-red/20 p-4 sm:p-5">
                  <SectionTitle title="En retard" />
                  <ul className="flex flex-col gap-2 text-sm">
                    {overdue.slice(0, 6).map((task) => (
                      <li key={task.id}>
                        <button
                          type="button"
                          onClick={() => openEdit(task)}
                          className="flex w-full items-center justify-between gap-2 text-left"
                        >
                          <span className="min-w-0 truncate font-medium">
                            {task.title}
                          </span>
                          <span className="shrink-0 text-xs text-lid-red">
                            {formatDate(task.date)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </Card>
              ) : null}
            </div>
          </div>
        </>
      ) : null}

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
        task={editing}
        goals={goals}
        defaultDate={today}
      />
    </div>
  );
}
