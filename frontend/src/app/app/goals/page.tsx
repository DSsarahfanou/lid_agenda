"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Spinner,
  Textarea,
} from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { Goal } from "@/lib/types";
import { IconPlus, IconTarget } from "@/components/Icons";

const HORIZONS: { value: Goal["horizon"]; label: string; hint: string }[] = [
  { value: "short", label: "Court terme", hint: "Cette semaine, ce mois" },
  { value: "medium", label: "Moyen terme", hint: "Ce trimestre" },
  { value: "long", label: "Long terme", hint: "Cette année et au-delà" },
];

const HORIZON_COLORS: Record<Goal["horizon"], string> = {
  short: "#0a3a9a",
  medium: "#b87d00",
  long: "#178a53",
};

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
  const confirm = useConfirm();
  const toast = useToast();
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

  useEffect(() => {
    const handler = () => void load();
    window.addEventListener("lid:data-changed", handler);
    return () => window.removeEventListener("lid:data-changed", handler);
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
        toast.success("Objectif mis à jour.");
      } else {
        await api("/goals", { method: "POST", body: JSON.stringify(payload) });
        toast.success("Objectif créé.");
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
    const accepted = await confirm({
      title: "Supprimer cet objectif ?",
      message: `« ${goal.title} » sera définitivement supprimé. Les activités liées seront conservées.`,
      confirmLabel: "Supprimer",
      tone: "danger",
    });
    if (!accepted) return;
    try {
      await api(`/goals/${goal.id}`, { method: "DELETE" });
      toast.success("Objectif supprimé.");
      void load();
    } catch {
      toast.error("Suppression impossible.");
    }
  }

  const average = goals.length
    ? Math.round(
        goals.reduce((sum, goal) => sum + goal.computed_progress, 0) / goals.length,
      )
    : 0;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow="Organisation"
        title="Objectifs"
        subtitle="Reliez vos activités à des caps clairs, du court au long terme."
        actions={
          <Button onClick={openCreate}>
            <IconPlus size={16} />
            Nouvel objectif
          </Button>
        }
      />

      {!loading && goals.length > 0 ? (
        <Card className="flex flex-wrap items-center gap-5 p-4">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-lid-blue-soft text-lid-blue">
            <IconTarget size={21} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
                Progression moyenne
              </p>
              <p className="font-display text-xl font-semibold tabular-nums text-lid-blue">
                {average}%
              </p>
            </div>
            <ProgressBar value={average} color="#0a3a9a" className="mt-2 h-2" />
          </div>
          <div className="flex gap-6 border-l border-lid-ink/8 pl-5 text-center">
            <div>
              <p className="font-display text-xl font-semibold tabular-nums">
                {goals.length}
              </p>
              <p className="text-[10px] uppercase tracking-[0.08em] text-lid-muted">
                Objectifs
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-semibold tabular-nums text-lid-green">
                {goals.filter((goal) => goal.computed_progress >= 100).length}
              </p>
              <p className="text-[10px] uppercase tracking-[0.08em] text-lid-muted">
                Atteints
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {loading ? <Spinner label="Chargement des objectifs…" /> : null}
      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
        >
          {error}
        </p>
      ) : null}

      {!loading && goals.length === 0 ? (
        <EmptyState
          icon="◎"
          title="Aucun objectif pour le moment"
          action={
            <Button size="sm" onClick={openCreate}>
              <IconPlus size={14} />
              Créer un premier objectif
            </Button>
          }
        >
          Commencez par un objectif simple à court terme, puis reliez-y vos
          activités.
        </EmptyState>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {HORIZONS.map((horizon) => {
          const items = goals.filter((goal) => goal.horizon === horizon.value);
          return (
            <div key={horizon.value} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold">{horizon.label}</h2>
                  <p className="text-[11px] text-lid-muted">{horizon.hint}</p>
                </div>
                <span
                  className="grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-xs font-bold tabular-nums"
                  style={{
                    backgroundColor: `${HORIZON_COLORS[horizon.value]}14`,
                    color: HORIZON_COLORS[horizon.value],
                  }}
                >
                  {items.length}
                </span>
              </div>

              {items.length === 0 ? (
                <button
                  type="button"
                  onClick={openCreate}
                  className="flex min-h-28 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-lid-ink/15 bg-white/35 px-4 py-6 text-center text-xs text-lid-muted transition-colors hover:border-lid-blue/30 hover:text-lid-blue"
                >
                  <IconPlus size={16} />
                  Ajouter un objectif
                </button>
              ) : (
                items.map((goal) => (
                  <Card
                    key={goal.id}
                    className="p-4"
                    style={{ borderTop: `3px solid ${HORIZON_COLORS[goal.horizon]}` }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="text-sm font-semibold leading-snug">
                          {goal.title}
                        </p>
                        {goal.description ? (
                          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-lid-muted">
                            {goal.description}
                          </p>
                        ) : null}
                      </button>
                      <span
                        className="shrink-0 font-display text-lg font-semibold tabular-nums"
                        style={{ color: HORIZON_COLORS[goal.horizon] }}
                      >
                        {goal.computed_progress}%
                      </span>
                    </div>

                    <ProgressBar
                      value={goal.computed_progress}
                      color={HORIZON_COLORS[goal.horizon]}
                      className="mt-3"
                    />

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-lid-muted">
                      <span>
                        {goal.mode === "linked"
                          ? `${goal.done_count}/${goal.total_count} activités`
                          : "Progression manuelle"}
                      </span>
                      <span>
                        {goal.deadline
                          ? formatDate(goal.deadline)
                          : "Sans échéance"}
                      </span>
                    </div>

                    <div className="mt-2.5 flex justify-end gap-1 border-t border-lid-ink/5 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEdit(goal)}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-lid-red hover:bg-lid-red/5 hover:text-lid-red"
                        onClick={() => remove(goal)}
                      >
                        Supprimer
                      </Button>
                    </div>
                  </Card>
                ))
              )}
            </div>
          );
        })}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? "Modifier l'objectif" : "Nouvel objectif"}
        description="Un cap clair se mesure et se relie à des activités concrètes."
      >
        <form onSubmit={save} className="flex flex-col gap-3">
          <Field label="Titre">
            <Input
              required
              autoFocus
              maxLength={500}
              placeholder="Ex. Publier deux articles ce mois"
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
            />
          </Field>
          <Field label="Description" hint="Facultatif">
            <Textarea
              rows={3}
              maxLength={5000}
              placeholder="Pourquoi cet objectif compte, comment vous le mesurerez…"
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
                  setDraft({
                    ...draft,
                    horizon: event.target.value as Goal["horizon"],
                  })
                }
              >
                {HORIZONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Échéance" hint="Facultatif">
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
            <Field
              label="Progression manuelle (%)"
              hint={
                draft.mode === "linked"
                  ? "Calculée automatiquement."
                  : "0 à 100."
              }
            >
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
            <p
              role="alert"
              className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
            >
              {formError}
            </p>
          ) : null}

          <div className="mt-1 flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setOpen(false)}
            >
              Annuler
            </Button>
            <Button type="submit" loading={pending}>
              {editing ? "Enregistrer" : "Créer l'objectif"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
