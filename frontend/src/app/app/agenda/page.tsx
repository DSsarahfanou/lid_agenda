"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskForm } from "@/components/TaskForm";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Segmented,
  Select,
  Spinner,
} from "@/components/ui";
import { api } from "@/lib/api";
import {
  DAY_SHORT,
  addDaysISO,
  addMonthsISO,
  capitalize,
  formatDate,
  formatMonth,
  isSameMonth,
  isWeekend,
  monthGridISO,
  startOfWeekISO,
  todayISO,
  weekdayShort,
} from "@/lib/format";
import {
  QUADRANTS,
  quadrantOf,
  type Goal,
  type Settings,
  type Task,
} from "@/lib/types";
import {
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconPlus,
  IconSearch,
} from "@/components/Icons";

type View = "day" | "week" | "month";

const VIEWS: { value: View; label: string }[] = [
  { value: "day", label: "Jour" },
  { value: "week", label: "Semaine" },
  { value: "month", label: "Mois" },
];

function colorOf(task: Task) {
  return QUADRANTS.find((item) => item.key === quadrantOf(task))!.color;
}

export default function AgendaPage() {
  const today = todayISO();
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState(today);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [defaultDate, setDefaultDate] = useState(today);
  const [defaultTime, setDefaultTime] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState("");
  const [quadrant, setQuadrant] = useState("");
  const [hideDone, setHideDone] = useState(false);

  const firstDay = settings?.first_day ?? 1;
  const startHour = settings?.start_hour ?? 5;
  const endHour = settings?.end_hour ?? 23;

  const grid = useMemo(
    () => monthGridISO(anchor, firstDay),
    [anchor, firstDay],
  );

  const { from, to } = useMemo(() => {
    if (view === "day") return { from: anchor, to: anchor };
    if (view === "week") {
      const start = startOfWeekISO(anchor, firstDay);
      return { from: start, to: addDaysISO(start, 6) };
    }
    return { from: grid[0], to: grid[41] };
  }, [view, anchor, firstDay, grid]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api<{ data: Task[] }>(`/tasks?from=${from}&to=${to}`);
      setTasks(response.data);
    } catch {
      setError("Impossible de charger l'agenda. Vérifiez votre connexion.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      api<{ data: Goal[] }>("/goals").catch(() => ({ data: [] as Goal[] })),
      api<{ data: Settings }>("/settings").catch(() => null),
    ]).then(([goalsResponse, settingsResponse]) => {
      if (cancelled) return;
      setGoals(goalsResponse.data);
      if (settingsResponse) setSettings(settingsResponse.data);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handler = () => void load();
    window.addEventListener("lid:data-changed", handler);
    return () => window.removeEventListener("lid:data-changed", handler);
  }, [load]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (hideDone && task.result === "done") return false;
      if (quadrant && quadrantOf(task) !== quadrant) return false;
      if (!needle) return true;
      return [task.title, task.category, task.location, task.notes]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(needle));
    });
  }, [tasks, search, quadrant, hideDone]);

  const byDay = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of filtered) {
      if (!task.date) continue;
      const list = map.get(task.date) ?? [];
      list.push(task);
      map.set(task.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.time ?? "99:99").localeCompare(b.time ?? "99:99"));
    }
    return map;
  }, [filtered]);

  const weekStart = startOfWeekISO(anchor, firstDay);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDaysISO(weekStart, index)),
    [weekStart],
  );

  function move(direction: -1 | 1) {
    if (view === "day") setAnchor((value) => addDaysISO(value, direction));
    else if (view === "week") setAnchor((value) => addDaysISO(value, direction * 7));
    else setAnchor((value) => addMonthsISO(value, direction));
  }

  function openNew(date: string, time?: string) {
    setEditing(null);
    setDefaultDate(date);
    setDefaultTime(time);
    setFormOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setDefaultTime(undefined);
    setFormOpen(true);
  }

  const label =
    view === "day"
      ? capitalize(formatDate(anchor, true))
      : view === "week"
        ? `${capitalize(formatDate(weekStart))} — ${formatDate(addDaysISO(weekStart, 6), true)}`
        : formatMonth(anchor);

  const hours = useMemo(() => {
    const list: number[] = [];
    for (let hour = startHour; hour < Math.max(startHour + 1, endHour); hour += 1) {
      list.push(hour);
    }
    return list;
  }, [startHour, endHour]);

  const dayTasks = byDay.get(anchor) ?? [];
  const dayAllDay = dayTasks.filter((task) => !task.time);
  const dayTimed = dayTasks.filter((task) => task.time);

  const total = filtered.length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Planification"
        title="Agenda"
        subtitle="Jour, semaine ou mois : gardez une vue nette sur ce qui compte."
        actions={
          <>
            <Segmented
              value={view}
              onChange={setView}
              options={VIEWS}
              ariaLabel="Choisir la vue de l'agenda"
            />
            <Button onClick={() => openNew(anchor)}>
              <IconPlus size={16} />
              Activité
            </Button>
          </>
        }
      />

      <Card className="flex flex-col gap-3 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => move(-1)}
              aria-label="Période précédente"
              className="px-2"
            >
              <IconChevronLeft size={16} />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setAnchor(today)}>
              Aujourd&apos;hui
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => move(1)}
              aria-label="Période suivante"
              className="px-2"
            >
              <IconChevronRight size={16} />
            </Button>
            <h2 className="ml-2 text-sm font-semibold sm:text-base">{label}</h2>
          </div>
          <span className="text-xs text-lid-muted">
            {total} activité{total > 1 ? "s" : ""}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-center">
          <div className="relative">
            <IconSearch
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lid-muted"
            />
            <Input
              className="pl-9"
              placeholder="Rechercher un titre, un lieu, une catégorie…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            value={quadrant}
            onChange={(event) => setQuadrant(event.target.value)}
            aria-label="Filtrer par quadrant"
            className="sm:w-52"
          >
            <option value="">Tous les quadrants</option>
            {QUADRANTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </Select>
          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-lid-ink/10 bg-white px-3 text-xs font-medium text-lid-ink/70">
            <input
              type="checkbox"
              checked={hideDone}
              onChange={(event) => setHideDone(event.target.checked)}
            />
            Masquer les terminées
          </label>
        </div>
      </Card>

      {loading ? <Spinner label="Chargement de l'agenda…" /> : null}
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
          {view === "day" ? (
            <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
              <Card className="overflow-hidden p-0">
                <div className="flex items-center justify-between border-b border-lid-ink/8 bg-white px-4 py-3">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
                      {weekdayShort(anchor)} {formatDate(anchor)}
                    </p>
                    <p className="text-sm font-semibold">
                      {dayTasks.length} activité{dayTasks.length > 1 ? "s" : ""}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => openNew(anchor)}
                  >
                    <IconPlus size={14} />
                    Ajouter
                  </Button>
                </div>

                {dayAllDay.length ? (
                  <div className="border-b border-lid-ink/8 bg-lid-blue-soft/40 px-4 py-3">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-lid-blue">
                      Toute la journée
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {dayAllDay.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => openEdit(task)}
                          className="flex items-center gap-2 rounded-lg border border-lid-ink/8 bg-white px-3 py-2 text-left text-sm transition-colors hover:border-lid-blue/30"
                          style={{ borderLeft: `3px solid ${colorOf(task)}` }}
                        >
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {task.title}
                          </span>
                          {task.result === "done" ? (
                            <Badge color="#178a53">Terminé</Badge>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="divide-y divide-lid-ink/6">
                  {hours.map((hour) => {
                    const slotTasks = dayTimed.filter(
                      (task) => task.time?.slice(0, 2) === String(hour).padStart(2, "0"),
                    );
                    return (
                      <div key={hour} className="group flex min-h-14">
                        <div className="w-14 shrink-0 border-r border-lid-ink/6 px-2 py-2 text-right text-[11px] font-semibold tabular-nums text-lid-muted">
                          {String(hour).padStart(2, "0")}:00
                        </div>
                        <button
                          type="button"
                          onClick={() => openNew(anchor, `${String(hour).padStart(2, "0")}:00`)}
                          className="flex flex-1 flex-col gap-1 px-3 py-2 text-left transition-colors hover:bg-lid-blue-soft/30"
                          aria-label={`Ajouter une activité à ${hour} heures`}
                        >
                          {slotTasks.length === 0 ? (
                            <span className="text-[11px] text-transparent transition-colors group-hover:text-lid-muted/50">
                              + Ajouter à {String(hour).padStart(2, "0")}:00
                            </span>
                          ) : (
                            slotTasks.map((task) => (
                              <span
                                key={task.id}
                                role="button"
                                tabIndex={0}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openEdit(task);
                                }}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.stopPropagation();
                                    openEdit(task);
                                  }
                                }}
                                className="flex cursor-pointer items-center gap-2 rounded-lg border border-lid-ink/8 bg-white px-2.5 py-1.5 shadow-sm transition-shadow hover:shadow"
                                style={{ borderLeft: `3px solid ${colorOf(task)}` }}
                              >
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-medium">
                                    {task.title}
                                  </span>
                                  <span className="flex items-center gap-1 text-[10px] text-lid-muted">
                                    <IconClock size={10} />
                                    {task.time}
                                    {task.end_time ? ` – ${task.end_time}` : ""}
                                    {task.location ? ` · ${task.location}` : ""}
                                  </span>
                                </span>
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: colorOf(task) }}
                                />
                              </span>
                            ))
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </Card>

              <div className="flex flex-col gap-4">
                <Card className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
                    Répartition du jour
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    {QUADRANTS.map((item) => {
                      const count = dayTasks.filter(
                        (task) => quadrantOf(task) === item.key,
                      ).length;
                      return (
                        <div key={item.key} className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="min-w-0 flex-1 truncate text-xs text-lid-ink/70">
                            {item.label}
                          </span>
                          <span className="text-xs font-semibold tabular-nums">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
                <Card className="p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
                    À ne pas oublier
                  </p>
                  {dayTasks.filter((task) => task.result !== "done").length === 0 ? (
                    <p className="mt-2 text-sm text-lid-muted">
                      Tout est terminé pour cette journée.
                    </p>
                  ) : (
                    <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                      {dayTasks
                        .filter((task) => task.result !== "done")
                        .slice(0, 5)
                        .map((task) => (
                          <li key={task.id} className="flex items-center gap-2">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: colorOf(task) }}
                            />
                            <span className="min-w-0 truncate">{task.title}</span>
                          </li>
                        ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          ) : null}

          {view === "week" ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
              {weekDays.map((day) => {
                const dayTasks = byDay.get(day) ?? [];
                const isToday = day === today;
                return (
                  <Card
                    key={day}
                    className={`flex min-h-32 flex-col p-2.5 sm:min-h-48 ${
                      isToday ? "ring-2 ring-lid-blue/30" : ""
                    } ${isWeekend(day) ? "bg-lid-cream/70" : ""}`}
                  >
                    <div className="flex items-start justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setAnchor(day);
                          setView("day");
                        }}
                        className="rounded-md px-1 text-left hover:bg-lid-blue-soft"
                        title="Ouvrir la vue du jour"
                      >
                        <p
                          className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${
                            isToday ? "text-lid-blue" : "text-lid-muted"
                          }`}
                        >
                          {DAY_SHORT[new Date(`${day}T12:00:00`).getDay()]}
                        </p>
                        <p
                          className={`text-lg font-semibold leading-none ${
                            isToday ? "text-lid-blue" : ""
                          }`}
                        >
                          {Number(day.slice(8))}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => openNew(day)}
                        className="grid h-6 w-6 place-items-center rounded-md text-lid-muted transition-colors hover:bg-lid-blue-soft hover:text-lid-blue"
                        aria-label={`Ajouter une activité le ${formatDate(day)}`}
                      >
                        <IconPlus size={14} />
                      </button>
                    </div>

                    <div className="mt-2 flex flex-1 flex-col gap-1">
                      {dayTasks.length === 0 ? (
                        <p className="py-2 text-[11px] text-lid-muted/50">—</p>
                      ) : (
                        dayTasks.map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => openEdit(task)}
                            className={`rounded-md border border-lid-ink/6 bg-white px-2 py-1.5 text-left text-[11px] leading-tight transition-colors hover:border-lid-blue/30 ${
                              task.result === "done" ? "opacity-60" : ""
                            }`}
                            style={{ borderLeft: `3px solid ${colorOf(task)}` }}
                          >
                            <span
                              className={`block truncate font-semibold ${
                                task.result === "done" ? "line-through" : ""
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="text-[10px] text-lid-muted">
                              {task.all_day ? "Journée" : task.time ?? "Sans heure"}
                            </span>
                          </button>
                        ))
                      )}
                    </div>

                    <p className="mt-1 text-right text-[10px] text-lid-muted/60">
                      {dayTasks.length || ""}
                    </p>
                  </Card>
                );
              })}
            </div>
          ) : null}

          {view === "month" ? (
            <Card className="overflow-hidden p-0">
              <div className="grid grid-cols-7 border-b border-lid-ink/8 bg-white">
                {Array.from({ length: 7 }, (_, index) => (
                  <div
                    key={index}
                    className="px-1 py-2 text-center text-[10px] font-semibold uppercase tracking-[0.1em] text-lid-muted"
                  >
                    {DAY_SHORT[(firstDay + index) % 7]}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {grid.map((day) => {
                  const dayTasks = byDay.get(day) ?? [];
                  const outside = !isSameMonth(day, anchor);
                  const isToday = day === today;
                  return (
                    <div
                      key={day}
                      className={`group relative min-h-[86px] border-b border-r border-lid-ink/6 p-1 sm:min-h-[112px] sm:p-1.5 ${
                        outside ? "bg-lid-ink/[0.025]" : "bg-white/60"
                      } ${isWeekend(day) && !outside ? "bg-lid-cream/60" : ""}`}
                    >
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setAnchor(day);
                            setView("day");
                          }}
                          className={`grid h-6 min-w-6 place-items-center rounded-full px-1 text-[11px] font-semibold tabular-nums transition-colors ${
                            isToday
                              ? "bg-lid-blue text-white"
                              : outside
                                ? "text-lid-muted/45 hover:bg-lid-ink/5"
                                : "text-lid-ink/75 hover:bg-lid-blue-soft"
                          }`}
                          aria-label={`Ouvrir le ${formatDate(day, true)}`}
                        >
                          {Number(day.slice(8))}
                        </button>
                        <button
                          type="button"
                          onClick={() => openNew(day)}
                          className="hidden h-5 w-5 place-items-center rounded text-lid-muted hover:bg-lid-blue-soft hover:text-lid-blue sm:grid"
                          aria-label={`Ajouter une activité le ${formatDate(day)}`}
                        >
                          <IconPlus size={12} />
                        </button>
                      </div>

                      <div className="mt-1 flex flex-col gap-0.5">
                        {dayTasks.slice(0, 3).map((task) => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => openEdit(task)}
                            className="flex items-center gap-1 rounded px-1 py-0.5 text-left transition-colors hover:bg-white"
                            title={task.title}
                          >
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: colorOf(task) }}
                            />
                            <span
                              className={`hidden truncate text-[10px] font-medium sm:block ${
                                task.result === "done"
                                  ? "text-lid-muted line-through"
                                  : "text-lid-ink/75"
                              }`}
                            >
                              {task.time ? `${task.time} ` : ""}
                              {task.title}
                            </span>
                          </button>
                        ))}
                        {dayTasks.length > 3 ? (
                          <button
                            type="button"
                            onClick={() => {
                              setAnchor(day);
                              setView("day");
                            }}
                            className="px-1 text-left text-[10px] font-semibold text-lid-blue hover:underline"
                          >
                            +{dayTasks.length - 3} de plus
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ) : null}

          {!loading && total === 0 ? (
            <EmptyState
              icon="◷"
              title="Aucune activité sur cette période"
              action={
                <Button size="sm" onClick={() => openNew(anchor)}>
                  <IconPlus size={14} />
                  Créer une activité
                </Button>
              }
            >
              Changez de période ou ajustez vos filtres pour retrouver vos
              activités.
            </EmptyState>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-lid-ink/8 bg-white/60 px-4 py-3">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
              Légende
            </span>
            {QUADRANTS.map((item) => (
              <span key={item.key} className="flex items-center gap-1.5 text-xs text-lid-ink/65">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
            ))}
          </div>
        </>
      ) : null}

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          void load();
          window.dispatchEvent(new Event("lid:data-changed"));
        }}
        task={editing}
        goals={goals}
        settings={settings}
        defaultDate={defaultDate}
        defaultTime={defaultTime}
      />
    </div>
  );
}
