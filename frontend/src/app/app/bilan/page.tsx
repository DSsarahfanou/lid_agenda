"use client";

import { useCallback, useEffect, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import { Button, Card, EmptyState, Field, Input, Spinner, Stat } from "@/components/ui";
import { api } from "@/lib/api";
import { addDaysISO, formatDate, formatDateTime, todayISO } from "@/lib/format";
import type { BilanResult, Goal, Task } from "@/lib/types";

export default function BilanPage() {
  const today = todayISO();
  const [start, setStart] = useState(today.slice(0, 8) + "01");
  const [end, setEnd] = useState(today);
  const [data, setData] = useState<BilanResult | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Task | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [bilan, goalsResponse] = await Promise.all([
        api<BilanResult>(`/bilan?from=${start}&to=${end}`),
        api<{ data: Goal[] }>("/goals"),
      ]);
      setData(bilan);
      setGoals(goalsResponse.data);
    } catch {
      setError("Bilan indisponible. Vérifiez la plage de dates.");
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bilan</h1>
          <p className="mt-1 text-sm text-black/50">
            Ce qui a été fait, ce qui a bougé, ce qui reste imprévu.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <Field label="Du" className="w-36">
            <Input type="date" value={start} onChange={(event) => setStart(event.target.value)} />
          </Field>
          <Field label="Au" className="w-36">
            <Input type="date" value={end} onChange={(event) => setEnd(event.target.value)} />
          </Field>
          <Button variant="secondary" onClick={() => void load()} disabled={loading}>
            Actualiser
          </Button>
        </div>
      </header>

      {loading ? <Spinner /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Terminées" value={data.stats.done} color="#287d70" />
            <Stat label="Partielles" value={data.stats.partial} color="#a66518" />
            <Stat label="Autres" value={data.stats.other} />
            <Stat
              label="Taux de réalisation"
              value={`${
                data.stats.total
                  ? Math.round(
                      ((data.stats.done + data.stats.partial * 0.5) / data.stats.total) *
                        100,
                    )
                  : 0
              }%`}
              hint={`${data.stats.total} activité(s)`}
            />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
                Activités de la période
              </h2>
              {data.tasks.length === 0 ? (
                <EmptyState title="Aucune activité sur la période" />
              ) : (
                <div className="flex max-h-96 flex-col gap-2 overflow-y-auto pr-1">
                  {data.tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      goals={goals}
                      compact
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

            <div className="flex flex-col gap-5">
              <Card>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
                  Créneaux déplacés
                </h2>
                {data.past.length === 0 ? (
                  <EmptyState title="Aucun report enregistré" />
                ) : (
                  <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
                    {data.past.slice(0, 30).map((item, index) => (
                      <li
                        key={`${item.task_id}-${index}`}
                        className="rounded-lg border border-black/5 bg-white/70 px-3 py-2 text-sm"
                      >
                        <p className="font-medium">{item.title}</p>
                        <p className="text-xs text-black/45">
                          Était prévu le {formatDate(String(item.before.date ?? ""))} ·{" "}
                          {formatDateTime(item.at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-black/50">
                  Imprévus
                </h2>
                {data.unplanned.length === 0 ? (
                  <EmptyState title="Aucun imprévu" />
                ) : (
                  <ul className="flex flex-col gap-2">
                    {data.unplanned.slice(0, 10).map((task) => (
                      <li key={task.id} className="text-sm">
                        <span className="font-medium">{task.title}</span>
                        <span className="ml-2 text-xs text-black/40">
                          {formatDate(task.date)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>

          <p className="text-xs text-black/35">
            Période analysée : {formatDate(data.from, true)} → {formatDate(data.to, true)}
            {" · "}
            <button
              type="button"
              className="underline hover:text-black/60"
              onClick={() => {
                setStart(addDaysISO(today, -6));
                setEnd(today);
              }}
            >
              7 derniers jours
            </button>
          </p>
        </>
      ) : null}

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void load()}
        task={editing}
        goals={goals}
      />
    </div>
  );
}
