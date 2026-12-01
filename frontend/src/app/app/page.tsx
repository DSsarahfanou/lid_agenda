"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { Button, Card, EmptyState, Spinner, Stat } from "@/components/ui";
import { api } from "@/lib/api";
import { addDaysISO, formatDate, minutesToHours, todayISO } from "@/lib/format";
import {
  QUADRANTS,
  quadrantOf,
  type Alert,
  type ChargeResult,
  type Goal,
  type Task,
} from "@/lib/types";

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
      setError("Impossible de charger votre espace.");
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    void load();
  }, [load]);

  const todayTasks = useMemo(
    () => tasks.filter((task) => task.date === today && !task.unplanned),
    [tasks, today],
  );
  const upcoming = useMemo(
    () =>
      tasks
        .filter((task) => task.date && task.date > today && task.date <= addDaysISO(today, 7))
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

  const quadrantCounts = useMemo(() => {
    const counts: Record<string, number> = { IU: 0, IpU: 0, pIU: 0, pIpU: 0 };
    for (const task of todayTasks) counts[quadrantOf(task)] += 1;
    return counts;
  }, [todayTasks]);

  const topGoals = goals.slice(0, 3);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-black/40">
            {formatDate(today, true)}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Bonjour, voici votre journée
          </h1>
        </div>
        <div className="flex gap-2">
          <Link href="/app/agenda">
            <Button variant="secondary">Ouvrir l&apos;agenda</Button>
          </Link>
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            + Nouvelle activité
          </Button>
        </div>
      </header>

      {loading ? <Spinner /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Aujourd'hui"
          value={todayTasks.length}
          hint={`${overdue.length} en retard`}
        />
        <Stat
          label="Charge 7 jours"
          value={charge ? minutesToHours(charge.total) : "—"}
          hint={
            charge?.capacity != null
              ? `Capacité ${minutesToHours(charge.capacity)}`
              : "Capacité non renseignée"
          }
        />
        <Stat
          label="Réalisées"
          value={tasks.filter((task) => task.result === "done").length}
          hint="Sur la période affichée"
        />
        <Stat
          label="Alertes"
          value={alerts.length}
          hint="Publications à consulter"
        />
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUADRANTS.map((quadrant) => (
          <div
            key={quadrant.key}
            className="rounded-xl border border-black/10 bg-white/70 p-3"
            style={{ borderTop: `3px solid ${quadrant.color}` }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-black/40">
              {quadrant.label}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {quadrantCounts[quadrant.key]}
            </p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">
                Aujourd&apos;hui
              </h2>
              <Link
                href="/app/tasks"
                className="text-xs font-medium text-lid-iu hover:underline"
              >
                Toutes les activités
              </Link>
            </div>
            {todayTasks.length === 0 ? (
              <EmptyState title="Aucune activité aujourd'hui">
                Ajoutez une priorité pour donner du sens à votre journée.
              </EmptyState>
            ) : (
              <div className="flex flex-col gap-2">
                {todayTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    goals={goals}
                    onEdit={(item) => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                    onChanged={load}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
              À venir
            </h2>
            {upcoming.length === 0 ? (
              <EmptyState title="Rien de prévu cette semaine" />
            ) : (
              <ul className="divide-y divide-black/5">
                {upcoming.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-2">
                    <span className="w-24 shrink-0 text-xs text-black/45">
                      {formatDate(task.date)}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(task);
                        setFormOpen(true);
                      }}
                      className="min-w-0 flex-1 truncate text-left text-sm hover:underline"
                    >
                      {task.title}
                    </button>
                    <span className="text-xs text-black/45">
                      {task.time ?? "—"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">
                Objectifs
              </h2>
              <Link
                href="/app/goals"
                className="text-xs font-medium text-lid-iu hover:underline"
              >
                Gérer
              </Link>
            </div>
            {topGoals.length === 0 ? (
              <EmptyState title="Aucun objectif défini" />
            ) : (
              <ul className="flex flex-col gap-3">
                {topGoals.map((goal) => (
                  <li key={goal.id}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-sm">{goal.title}</span>
                      <span className="text-xs tabular-nums text-black/45">
                        {goal.computed_progress}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/10">
                      <div
                        className="h-full rounded-full bg-lid-ipu"
                        style={{ width: `${goal.computed_progress}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-black/50">
                Alertes
              </h2>
              <Link
                href="/app/publications"
                className="text-xs font-medium text-lid-iu hover:underline"
              >
                Publications
              </Link>
            </div>
            {alerts.length === 0 ? (
              <EmptyState title="Aucune alerte" />
            ) : (
              <ul className="flex flex-col gap-2">
                {alerts.slice(0, 5).map((alert) => (
                  <li
                    key={alert.id}
                    className="rounded-lg border border-black/5 bg-white/70 px-3 py-2 text-sm"
                  >
                    {alert.text}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {overdue.length > 0 ? (
            <Card>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-lid-iu">
                En retard
              </h2>
              <ul className="flex flex-col gap-1.5 text-sm">
                {overdue.slice(0, 6).map((task) => (
                  <li key={task.id} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate">{task.title}</span>
                    <span className="shrink-0 text-xs text-black/40">
                      {formatDate(task.date)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>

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
