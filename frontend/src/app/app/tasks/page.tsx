"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { Button, Card, EmptyState, Input, Select, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, todayISO } from "@/lib/format";
import {
  QUADRANTS,
  RESULTS,
  quadrantOf,
  type Goal,
  type Task,
} from "@/lib/types";

export default function TasksPage() {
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

  async function restore(task: Task) {
    await api(`/tasks/${task.id}/restore`, { method: "POST" }).catch(() => null);
    void load();
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Activités</h1>
          <p className="mt-1 text-sm text-black/50">
            {visible.length} activité{visible.length > 1 ? "s" : ""} affichée
            {visible.length > 1 ? "s" : ""}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          + Nouvelle activité
        </Button>
      </header>

      <Card className="flex flex-col gap-3 p-4">
        <div className="grid gap-2 md:grid-cols-3">
          <Input
            placeholder="Rechercher un titre, une note, une catégorie…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select value={result} onChange={(event) => setResult(event.target.value)}>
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
          >
            <option value="">Tous les quadrants</option>
            {QUADRANTS.map((item) => (
              <option key={item.key} value={item.key}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex items-center gap-2 text-sm text-black/55">
          <input
            type="checkbox"
            checked={showDeleted}
            onChange={(event) => setShowDeleted(event.target.checked)}
          />
          Afficher la corbeille
        </label>
      </Card>

      {loading ? <Spinner /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && visible.length === 0 ? (
        <EmptyState title="Aucune activité ne correspond">
          Modifiez les filtres ou créez une nouvelle activité.
        </EmptyState>
      ) : null}

      {showDeleted ? (
        <div className="flex flex-col gap-2">
          {visible.map((task) => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white/60 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium line-through">{task.title}</p>
                <p className="text-xs text-black/40">{formatDate(task.date)}</p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => restore(task)}>
                Restaurer
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {visible.map((task) => (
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

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
        task={editing}
        goals={goals}
        defaultDate={todayISO()}
      />
    </div>
  );
}
