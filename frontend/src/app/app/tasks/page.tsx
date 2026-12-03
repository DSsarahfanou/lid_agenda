"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import {
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Spinner,
} from "@/components/ui";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { formatDate, relativeDayLabel, todayISO } from "@/lib/format";
import {
  QUADRANTS,
  RESULTS,
  quadrantOf,
  type Goal,
  type Task,
} from "@/lib/types";
import { IconPlus, IconSearch } from "@/components/Icons";

export default function TasksPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [result, setResult] = useState("");
  const [quadrant, setQuadrant] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("query", search.trim());
      if (result) params.set("result", result);
      if (showDeleted) params.set("trashed", "1");
      const query = params.toString();
      const [tasksResponse, goalsResponse] = await Promise.all([
        api<{ data: Task[] }>(`/tasks${query ? `?${query}` : ""}`),
        api<{ data: Goal[] }>("/goals"),
      ]);
      setTasks(tasksResponse.data);
      setGoals(goalsResponse.data);
    } catch {
      setError("Impossible de charger les activités.");
    } finally {
      setLoading(false);
    }
  }, [search, result, showDeleted]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  useEffect(() => {
    const handler = () => void load();
    window.addEventListener("lid:data-changed", handler);
    return () => window.removeEventListener("lid:data-changed", handler);
  }, [load]);

  const visible = useMemo(() => {
    const filtered = quadrant
      ? tasks.filter((task) => quadrantOf(task) === quadrant)
      : tasks;
    return [...filtered].sort((a, b) => {
      const left = `${a.date ?? "9999"}-${a.time ?? "99:99"}`;
      const right = `${b.date ?? "9999"}-${b.time ?? "99:99"}`;
      return right.localeCompare(left);
    });
  }, [tasks, quadrant]);

  const grouped = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of visible) {
      const key = task.date ?? "Sans date";
      const list = map.get(key) ?? [];
      list.push(task);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [visible]);

  async function restore(task: Task) {
    try {
      await api(`/tasks/${task.id}/restore`, { method: "POST" });
      toast.success("Activité restaurée.");
      void load();
    } catch {
      toast.error("Restauration impossible.");
    }
  }

  const activeFilters = Boolean(search || result || quadrant);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Organisation"
        title="Activités"
        subtitle={`${visible.length} activité${visible.length > 1 ? "s" : ""} affichée${visible.length > 1 ? "s" : ""}${activeFilters ? " selon vos filtres" : ""}.`}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <IconPlus size={16} />
            Nouvelle activité
          </Button>
        }
      />

      <Card className="flex flex-col gap-3 p-3 sm:p-4">
        <div className="grid gap-2 md:grid-cols-3">
          <div className="relative">
            <IconSearch
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lid-muted"
            />
            <Input
              className="pl-9"
              placeholder="Rechercher un titre, une note, une catégorie…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Rechercher une activité"
            />
          </div>
          <Select
            value={result}
            onChange={(event) => setResult(event.target.value)}
            aria-label="Filtrer par réalisation"
          >
            <option value="">Toutes les réalisations</option>
            {RESULTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
          <Select
            value={quadrant}
            onChange={(event) => setQuadrant(event.target.value)}
            aria-label="Filtrer par quadrant"
          >
            <option value="">Tous les quadrants</option>
            {QUADRANTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-lid-ink/70">
            <input
              type="checkbox"
              checked={showDeleted}
              onChange={(event) => setShowDeleted(event.target.checked)}
            />
            Afficher la corbeille
          </label>
          {activeFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setResult("");
                setQuadrant("");
              }}
            >
              Réinitialiser les filtres
            </Button>
          ) : null}
        </div>
      </Card>

      {loading ? <Spinner label="Chargement des activités…" /> : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      {!loading && visible.length === 0 ? (
        <EmptyState
          icon={showDeleted ? "♻" : "✦"}
          title={
            showDeleted
              ? "La corbeille est vide"
              : "Aucune activité ne correspond"
          }
          action={
            !showDeleted ? (
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
              >
                <IconPlus size={14} />
                Créer une activité
              </Button>
            ) : undefined
          }
        >
          {showDeleted
            ? "Les activités supprimées apparaîtront ici."
            : "Modifiez les filtres ou créez une nouvelle activité."}
        </EmptyState>
      ) : null}

      {showDeleted ? (
        <div className="flex flex-col gap-2">
          {visible.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-lid-ink/10 bg-white/70 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium line-through">
                  {task.title}
                </p>
                <p className="text-xs text-lid-muted">
                  {task.date ? formatDate(task.date) : "Sans date"}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => restore(task)}
              >
                Restaurer
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {grouped.map(([date, items]) => (
            <section key={date} className="flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
                  {date === "Sans date" ? date : relativeDayLabel(date)}
                </h2>
                <span className="h-px flex-1 bg-lid-ink/8" />
                <span className="text-[11px] tabular-nums text-lid-muted/70">
                  {items.length}
                </span>
              </div>
              {items.map((task) => (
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
            </section>
          ))}
        </div>
      )}

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          toast.success(editing ? "Activité mise à jour." : "Activité créée.");
          void load();
        }}
        task={editing}
        goals={goals}
        defaultDate={todayISO()}
      />
    </div>
  );
}
