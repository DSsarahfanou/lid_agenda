"use client";

import { useEffect, useMemo, useState } from "react";
import { ApiError, api } from "@/lib/api";
import {
  DECISIONS,
  QUADRANTS,
  RESULTS,
  quadrantOf,
  type Goal,
  type Settings,
  type Task,
  type TaskDecision,
  type TaskResult,
} from "@/lib/types";
import { Button, Field, Input, Modal, Select, Textarea } from "@/components/ui";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: (tasks: Task[]) => void;
  task?: Task | null;
  goals: Goal[];
  settings?: Settings | null;
  defaultDate?: string;
};

type FormState = {
  title: string;
  date: string;
  time: string;
  allDay: boolean;
  duration: string;
  quadrant: string;
  decision: TaskDecision;
  result: TaskResult;
  category: string;
  location: string;
  notes: string;
  goalId: string;
  deadline: string;
  delegateTo: string;
  travel: string;
  supervision: string;
  marginMode: "minutes" | "percent";
  marginValue: string;
  unplanned: boolean;
  fixed: boolean;
  repeat: "none" | "daily" | "weekly" | "monthly";
  interval: string;
  count: string;
  reminders: string;
  scope: "one" | "following" | "all";
};

function initialState(task: Task | null | undefined, defaultDate?: string): FormState {
  return {
    title: task?.title ?? "",
    date: task?.date ?? defaultDate ?? "",
    time: task?.time ?? "",
    allDay: task?.all_day ?? false,
    duration: task?.duration != null ? String(task.duration) : "",
    quadrant: task ? quadrantOf(task) : "IU",
    decision: task?.decision ?? "execute",
    result: task?.result ?? "todo",
    category: task?.category ?? "",
    location: task?.location ?? "",
    notes: task?.notes ?? "",
    goalId: task?.goal_id ? String(task.goal_id) : "",
    deadline: task?.deadline ?? "",
    delegateTo: task?.delegate_to ?? "",
    travel: task?.travel != null ? String(task.travel) : "",
    supervision: task?.supervision != null ? String(task.supervision) : "",
    marginMode: task?.margin_mode ?? "minutes",
    marginValue: task?.margin_value != null ? String(task.margin_value) : "",
    unplanned: task?.unplanned ?? false,
    fixed: task?.fixed ?? false,
    repeat: "none",
    interval: "1",
    count: "1",
    reminders: task?.reminders?.join(", ") ?? "",
    scope: "one",
  };
}

function numberOf(value: string): number | null {
  if (value.trim() === "") return null;
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

export function TaskForm({
  open,
  onClose,
  onSaved,
  task = null,
  goals,
  settings,
  defaultDate,
}: Props) {
  const [form, setForm] = useState<FormState>(() => initialState(task, defaultDate));
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initialState(task, defaultDate));
      setError(null);
    }
  }, [open, task, defaultDate]);

  const remindersHint = useMemo(() => {
    const list = settings?.default_delays ?? [];
    return list.length ? `Par défaut : ${list.join(", ")} min` : undefined;
  }, [settings]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const quadrant =
      QUADRANTS.find((item) => item.key === form.quadrant) ?? QUADRANTS[0];

    const payload: Record<string, unknown> = {
      title: form.title,
      date: form.date || null,
      time: form.allDay ? null : form.time || null,
      all_day: form.allDay,
      duration: form.allDay ? null : numberOf(form.duration),
      important: quadrant.important,
      urgent: quadrant.urgent,
      decision: form.decision,
      result: form.result,
      category: form.category || null,
      location: form.location || null,
      notes: form.notes || null,
      goal_id: form.goalId ? Number(form.goalId) : null,
      deadline: form.deadline || null,
      delegate_to: form.delegateTo || null,
      travel: numberOf(form.travel) ?? 0,
      supervision: numberOf(form.supervision) ?? 0,
      margin_mode: form.marginMode,
      margin_value: numberOf(form.marginValue) ?? 0,
      unplanned: form.unplanned,
      fixed: form.fixed,
      reminder_delays: form.reminders
        .split(/[,;\s]+/)
        .map((value) => value.trim())
        .filter(Boolean)
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value)),
    };

    try {
      if (task) {
        payload.scope = form.scope;
        payload.version = task.version;
        const response = await api<{ data: Task }>(`/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        onSaved([response.data]);
      } else {
        payload.repeat = form.repeat;
        payload.interval = Number(form.interval) || 1;
        payload.count = form.repeat === "none" ? 1 : Number(form.count) || 1;
        const response = await api<{ data: Task[] }>("/tasks", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        onSaved(response.data);
      }
      onClose();
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.firstError() ?? cause.message
          : "Enregistrement impossible.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={task ? "Modifier l'activité" : "Nouvelle activité"}
      wide
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Titre">
          <Input
            required
            autoFocus
            maxLength={500}
            placeholder="Ex. Rédiger la note de veille"
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
          />
        </Field>

        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-black/50">
            Quadrant LiD
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {QUADRANTS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => update("quadrant", item.key)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors ${
                  form.quadrant === item.key
                    ? "border-transparent text-white"
                    : "border-black/10 bg-white text-black/65 hover:border-black/25"
                }`}
                style={
                  form.quadrant === item.key ? { backgroundColor: item.color } : undefined
                }
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      form.quadrant === item.key ? "white" : item.color,
                  }}
                />
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date">
            <Input
              type="date"
              value={form.date}
              onChange={(event) => update("date", event.target.value)}
            />
          </Field>
          <Field label="Heure de début">
            <Input
              type="time"
              value={form.time}
              disabled={form.allDay}
              onChange={(event) => update("time", event.target.value)}
            />
          </Field>
          <Field label="Durée (minutes)">
            <Input
              type="number"
              min={1}
              max={10080}
              disabled={form.allDay}
              placeholder="60"
              value={form.duration}
              onChange={(event) => update("duration", event.target.value)}
            />
          </Field>
          <Field label="Échéance">
            <Input
              type="date"
              value={form.deadline}
              onChange={(event) => update("deadline", event.target.value)}
            />
          </Field>
        </div>

        <label className="flex items-center gap-2 text-sm text-black/65">
          <input
            type="checkbox"
            checked={form.allDay}
            onChange={(event) => update("allDay", event.target.checked)}
          />
          Toute la journée
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Décision">
            <Select
              value={form.decision}
              onChange={(event) =>
                update("decision", event.target.value as TaskDecision)
              }
            >
              {DECISIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Réalisation">
            <Select
              value={form.result}
              onChange={(event) => update("result", event.target.value as TaskResult)}
            >
              {RESULTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Objectif lié">
            <Select
              value={form.goalId}
              onChange={(event) => update("goalId", event.target.value)}
            >
              <option value="">Aucun</option>
              {goals.map((goal) => (
                <option key={goal.id} value={goal.id}>
                  {goal.title}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Catégorie">
            <Input
              maxLength={100}
              placeholder="Réunion, rédaction…"
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
            />
          </Field>
          <Field label="Lieu">
            <Input
              maxLength={500}
              value={form.location}
              onChange={(event) => update("location", event.target.value)}
            />
          </Field>
          <Field label="Délégué à">
            <Input
              maxLength={200}
              value={form.delegateTo}
              onChange={(event) => update("delegateTo", event.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Marge">
            <Input
              type="number"
              min={0}
              step="0.5"
              value={form.marginValue}
              onChange={(event) => update("marginValue", event.target.value)}
            />
          </Field>
          <Field label="Mode de marge">
            <Select
              value={form.marginMode}
              onChange={(event) =>
                update("marginMode", event.target.value as "minutes" | "percent")
              }
            >
              <option value="minutes">Minutes</option>
              <option value="percent">Pourcentage</option>
            </Select>
          </Field>
          <Field label="Trajet (min)">
            <Input
              type="number"
              min={0}
              value={form.travel}
              onChange={(event) => update("travel", event.target.value)}
            />
          </Field>
          <Field label="Supervision (min)">
            <Input
              type="number"
              min={0}
              value={form.supervision}
              onChange={(event) => update("supervision", event.target.value)}
            />
          </Field>
          <Field label="Rappels (minutes)" hint={remindersHint} className="sm:col-span-2">
            <Input
              placeholder="10, 30"
              value={form.reminders}
              onChange={(event) => update("reminders", event.target.value)}
            />
          </Field>
        </div>

        <Field label="Notes">
          <Textarea
            rows={3}
            maxLength={20000}
            value={form.notes}
            onChange={(event) => update("notes", event.target.value)}
          />
        </Field>

        <div className="flex flex-wrap gap-4 text-sm text-black/65">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.unplanned}
              onChange={(event) => update("unplanned", event.target.checked)}
            />
            Non planifiée
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={form.fixed}
              onChange={(event) => update("fixed", event.target.checked)}
            />
            Créneau fixe
          </label>
        </div>

        {!task ? (
          <div className="grid gap-3 rounded-xl border border-black/10 bg-white/60 p-3 sm:grid-cols-3">
            <Field label="Répétition">
              <Select
                value={form.repeat}
                onChange={(event) =>
                  update(
                    "repeat",
                    event.target.value as FormState["repeat"],
                  )
                }
              >
                <option value="none">Aucune</option>
                <option value="daily">Tous les jours</option>
                <option value="weekly">Toutes les semaines</option>
                <option value="monthly">Tous les mois</option>
              </Select>
            </Field>
            <Field label="Intervalle">
              <Input
                type="number"
                min={1}
                max={365}
                disabled={form.repeat === "none"}
                value={form.interval}
                onChange={(event) => update("interval", event.target.value)}
              />
            </Field>
            <Field label="Occurrences">
              <Input
                type="number"
                min={1}
                max={366}
                disabled={form.repeat === "none"}
                value={form.count}
                onChange={(event) => update("count", event.target.value)}
              />
            </Field>
          </div>
        ) : task.series_id ? (
          <Field label="Portée de la modification">
            <Select
              value={form.scope}
              onChange={(event) =>
                update("scope", event.target.value as FormState["scope"])
              }
            >
              <option value="one">Cette occurrence</option>
              <option value="following">Cette occurrence et les suivantes</option>
              <option value="all">Toute la série</option>
            </Select>
          </Field>
        ) : null}

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Enregistrement…" : task ? "Enregistrer" : "Créer"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
