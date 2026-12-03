"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TaskCard } from "@/components/TaskCard";
import { TaskForm } from "@/components/TaskForm";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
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
  formatDateTime,
  todayISO,
} from "@/lib/format";
import type { BilanResult, Goal, Task } from "@/lib/types";
import {
  IconAlert,
  IconCheck,
  IconClock,
  IconRefresh,
} from "@/components/Icons";

export default function BilanPage() {
  const today = todayISO();
  const [start, setStart] = useState(`${today.slice(0, 8)}01`);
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

  useEffect(() => {
    const handler = () => void load();
    window.addEventListener("lid:data-changed", handler);
    return () => window.removeEventListener("lid:data-changed", handler);
  }, [load]);

  const rate = useMemo(() => {
    if (!data || data.stats.total === 0) return 0;
    return Math.round(
      ((data.stats.done + data.stats.partial * 0.5) / data.stats.total) * 100,
    );
  }, [data]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Analyse"
        title="Bilan"
        subtitle="Ce qui a été fait, ce qui a bougé, ce qui reste imprévu."
        actions={
          <div className="flex flex-wrap items-end gap-2">
            <Field label="Du" className="w-36">
              <Input
                type="date"
                value={start}
                onChange={(event) => setStart(event.target.value)}
              />
            </Field>
            <Field label="Au" className="w-36">
              <Input
                type="date"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
              />
            </Field>
            <Button variant="secondary" onClick={() => void load()} loading={loading}>
              <IconRefresh size={15} />
              Actualiser
            </Button>
          </div>
        }
      />

      {loading ? <Spinner label="Calcul du bilan…" /> : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      {data && !loading ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat
              label="Terminées"
              value={data.stats.done}
              color="#178a53"
              icon={<IconCheck size={15} />}
            />
            <Stat
              label="Partielles"
              value={data.stats.partial}
              color="#b87d00"
              icon={<IconClock size={15} />}
            />
            <Stat
              label="Autres"
              value={data.stats.other}
              hint="À faire, en cours, non faites"
              color="#667085"
              icon={<IconAlert size={15} />}
            />
            <Stat
              label="Taux de réalisation"
              value={`${rate}%`}
              hint={`${data.stats.total} activité(s)`}
              color="#0a3a9a"
            />
          </div>

          <Card className="p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <SectionTitle title="Progression de la période" className="mb-0" />
              <span className="font-display text-xl font-semibold tabular-nums text-lid-blue">
                {rate}%
              </span>
            </div>
            <ProgressBar value={rate} color="#0a3a9a" className="mt-3 h-2.5" />
            <p className="mt-2 text-xs text-lid-muted">
              {formatDate(data.from, true)} → {formatDate(data.to, true)} · les
              activités partielles comptent pour moitié.
            </p>
          </Card>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-4 sm:p-5">
              <SectionTitle title="Activités de la période" />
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
              <Card className="p-4 sm:p-5">
                <SectionTitle title="Créneaux déplacés" />
                {data.past.length === 0 ? (
                  <EmptyState title="Aucun report enregistré" icon="↺">
                    Les activités déplacées apparaîtront ici.
                  </EmptyState>
                ) : (
                  <ul className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
                    {data.past.slice(0, 30).map((item, index) => (
                      <li
                        key={`${item.task_id}-${index}`}
                        className="rounded-lg border border-lid-ink/8 bg-white/70 px-3 py-2 text-sm"
                      >
                        <p className="font-medium">{item.title}</p>
                        <p className="mt-0.5 text-xs text-lid-muted">
                          Était prévu le{" "}
                          {formatDate(String(item.before.date ?? ""))} ·{" "}
                          {formatDateTime(item.at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-4 sm:p-5">
                <SectionTitle title="Imprévus" />
                {data.unplanned.length === 0 ? (
                  <EmptyState title="Aucun imprévu" icon="✓">
                    Votre semaine a tenu ses promesses.
                  </EmptyState>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {data.unplanned.slice(0, 10).map((task) => (
                      <li
                        key={task.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-lid-yellow/20 bg-lid-yellow/[0.05] px-3 py-2 text-sm"
                      >
                        <span className="min-w-0 truncate font-medium">
                          {task.title}
                        </span>
                        <span className="shrink-0 text-xs text-lid-muted">
                          {formatDate(task.date)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-lid-muted">
            <span>
              Période analysée : {formatDate(data.from, true)} →{" "}
              {formatDate(data.to, true)}
            </span>
            <span className="h-3 w-px bg-lid-ink/10" />
            <button
              type="button"
              className="font-semibold text-lid-blue hover:underline"
              onClick={() => {
                setStart(addDaysISO(today, -6));
                setEnd(today);
              }}
            >
              7 derniers jours
            </button>
            <button
              type="button"
              className="font-semibold text-lid-blue hover:underline"
              onClick={() => {
                setStart(`${today.slice(0, 8)}01`);
                setEnd(today);
              }}
            >
              Ce mois
            </button>
          </div>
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
