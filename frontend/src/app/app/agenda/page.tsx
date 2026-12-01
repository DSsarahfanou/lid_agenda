"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskForm } from "@/components/TaskForm";
import { Button, Card, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import {
  DAY_SHORT,
  addDaysISO,
  formatDate,
  startOfWeekISO,
  todayISO,
} from "@/lib/format";
import {
  QUADRANTS,
  quadrantOf,
  type Goal,
  type Task,
} from "@/lib/types";

export default function AgendaPage() {
  const today = todayISO();
  const [anchor, setAnchor] = useState(today);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = useState(today);

  const weekStart = useMemo(() => startOfWeekISO(anchor, 1), [anchor]);
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDaysISO(weekStart, index)),
    [weekStart],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const from = weekStart;
      const to = addDaysISO(weekStart, 6);
      const [tasksResponse, goalsResponse] = await Promise.all([
        api<{ data: Task[] }>(`/tasks?from=${from}&to=${to}`),
        api<{ data: Goal[] }>("/goals"),
      ]);
      setTasks(tasksResponse.data);
      setGoals(goalsResponse.data);
    } catch {
      setError("Impossible de charger l'agenda.");
    } finally {
      setLoading(false);
    }
  }, [weekStart]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNew(day: string) {
    setEditing(null);
    setDefaultDate(day);
    setFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setFormOpen(true);
  }

  const weekLabel = `${formatDate(weekStart, true)} — ${formatDate(
    addDaysISO(weekStart, 6),
    true,
  )}`;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agenda</h1>
          <p className="mt-1 text-sm capitalize text-black/50">{weekLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setAnchor(addDaysISO(anchor, -7))}>
            ← Semaine
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAnchor(today)}>
            Aujourd&apos;hui
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAnchor(addDaysISO(anchor, 7))}>
            Semaine →
          </Button>
          <Button onClick={() => openNew(today)}>+ Activité</Button>
        </div>
      </header>

      {loading ? <Spinner /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <div className="grid gap-2 md:grid-cols-7">
        {days.map((day) => {
          const dayTasks = tasks
            .filter((task) => task.date === day || (!task.date && day === today))
            .sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
          const isToday = day === today;
          const date = new Date(`${day}T12:00:00`);

          return (
            <Card
              key={day}
              className={`min-h-44 ${isToday ? "ring-2 ring-lid-iu/40" : ""}`}
              style={{ padding: "0.75rem" }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-black/40">
                    {DAY_SHORT[date.getDay()]}
                  </p>
                  <p
                    className={`text-lg font-semibold ${isToday ? "text-lid-iu" : ""}`}
                  >
                    {date.getDate()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openNew(day)}
                  className="rounded-md px-2 py-0.5 text-lg leading-none text-black/30 hover:bg-black/5 hover:text-black/60"
                  aria-label={`Ajouter une activité le ${formatDate(day)}`}
                >
                  +
                </button>
              </div>

              <div className="mt-2 flex flex-col gap-1.5">
                {dayTasks.length === 0 ? (
                  <p className="text-xs text-black/25">—</p>
                ) : (
                  dayTasks.map((task) => {
                    const quadrant = QUADRANTS.find(
                      (item) => item.key === quadrantOf(task),
                    )!;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => openEdit(task)}
                        className="rounded-md border border-black/5 bg-white px-2 py-1 text-left text-[11px] leading-tight transition-colors hover:border-black/20"
                        style={{ boxShadow: `inset 3px 0 0 ${quadrant.color}` }}
                      >
                        <span className="block truncate font-medium">
                          {task.title}
                        </span>
                        <span className="text-black/45">
                          {task.all_day ? "Journée" : task.time ?? "Non planifié"}
                          {task.unplanned ? " · non planifié" : ""}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
        task={editing}
        goals={goals}
        defaultDate={defaultDate}
      />
    </div>
  );
}
