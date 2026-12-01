"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card, EmptyState, Field, Input, Modal, Select, Spinner, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Goal } from "@/lib/types";

const HORIZONS: { value: Goal["horizon"]; label: string }[] = [
  { value: "short", label: "Court terme" },
  { value: "medium", label: "Moyen terme" },
  { value: "long", label: "Long terme" },
];

type Draft = {
  title: string;
  description: string;
  horizon: Goal["horizon"];
  deadline: string;
  mode: Goal["mode"];
  progress: string;
};

const EMPTY: Draft = {
  title: "",
  description: "",
  horizon: "short",
  deadline: "",
  mode: "manual",
  progress: "0",
};

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Goal | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api<{ data: Goal[] }>("/goals");
      setGoals(response.data);
      setError(null);
    } catch {
      setError("Impossible de charger les objectifs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setDraft(EMPTY);
    setFormError(null);
    setOpen(true);
  }

  function openEdit(goal: Goal) {
    setEditing(goal);
    setDraft({
      title: goal.title,
      description: goal.description ?? "",
      horizon: goal.horizon,
      deadline: goal.deadline ?? "",
      mode: goal.mode,
      progress: String(goal.progress),
    });
    setFormError(null);
    setOpen(true);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setFormError(null);

    const payload = {
      title: draft.title,
      description: draft.description || null,
      horizon: draft.horizon,
      deadline: draft.deadline || null,
      mode: draft.mode,
      progress: Number(draft.progress) || 0,
    };

    try {
      if (editing) {
        await api(`/goals/${editing.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await api("/goals", { method: "POST", body: JSON.stringify(payload) });
      }
      setOpen(false);
      void load();
    } catch {
      setFormError("Enregistrement impossible. Vérifiez le titre et l'échéance.");
    } finally {
      setPending(false);
    }
  }

  async function remove(goal: Goal) {
    if (!window.confirm(`Supprimer l'objectif « ${goal.title} » ?`)) return;
    await api(`/goals/${goal.id}`, { method: "DELETE" }).catch(() => null);
    void load();
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Objectifs</h1>
          <p className="mt-1 text-sm text-black/50">
            Reliez vos activités à des caps clairs, court, moyen et long terme.
          </p>
        </div>
        <Button onClick={openCreate}>+ Nouvel objectif</Button>
      </header>

      {loading ? <Spinner /> : null}
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {!loading && goals.length === 0 ? (
        <EmptyState title="Aucun objectif pour le moment">
          Commencez par un objectif simple à court terme.
        </EmptyState>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {HORIZONS.map((horizon) => {
          const items = goals.filter((goal) => goal.horizon === horizon.value);
          if (items.length === 0) return null;
          return (
            <div key={horizon.value} className="flex flex-col gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-black/40">
                {horizon.label}
              </h2>
              {items.map((goal) => (
                <Card key={goal.id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(goal)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-semibold">{goal.title}</p>
                      {goal.description ? (
                        <p className="mt-0.5 line-clamp-2 text-xs text-black/45">
                          {goal.description}
                        </p>
                      ) : null}
                    </button>
                    <span className="text-sm font-semibold tabular-nums text-lid-ipu">
                      {goal.computed_progress}%
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/10">
                    <div
                      className="h-full rounded-full bg-lid-ipu"
                      style={{ width: `${goal.computed_progress}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-black/40">
                    <span>
                      {goal.mode === "linked"
                        ? `${goal.done_count}/${goal.total_count} activités`
                        : "Progression manuelle"}
                    </span>
                    <span>{goal.deadline ? formatDate(goal.deadline) : "Sans échéance"}</span>
                  </div>

                  <div className="mt-2 flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(goal)}>
                      Modifier
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => remove(goal)}>
                      Supprimer
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Modifier l'objectif" : "Nouvel objectif"}
      >
        <form onSubmit={save} className="flex flex-col gap-3">
          <Field label="Titre">
            <Input
              required
              maxLength={500}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          </Field>
          <Field label="Description">
            <Textarea
              rows={3}
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Horizon">
              <Select
                value={draft.horizon}
                onChange={(event) =>
                  setDraft({ ...draft, horizon: event.target.value as Goal["horizon"] })
                }
              >
                {HORIZONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Échéance">
              <Input
                type="date"
                value={draft.deadline}
                onChange={(event) =>
                  setDraft({ ...draft, deadline: event.target.value })
                }
              />
            </Field>
            <Field label="Mode de progression">
              <Select
                value={draft.mode}
                onChange={(event) =>
                  setDraft({ ...draft, mode: event.target.value as Goal["mode"] })
                }
              >
                <option value="manual">Manuel</option>
                <option value="linked">Calculé depuis les activités</option>
              </Select>
            </Field>
            <Field label="Progression manuelle (%)">
              <Input
                type="number"
                min={0}
                max={100}
                disabled={draft.mode === "linked"}
                value={draft.progress}
                onChange={(event) =>
                  setDraft({ ...draft, progress: event.target.value })
                }
              />
            </Field>
          </div>

          {formError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
