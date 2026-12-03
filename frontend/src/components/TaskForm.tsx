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
import { IconClock, IconMapPin, IconSparkles } from "@/components/Icons";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: (tasks: Task[]) => void;
  task?: Task | null;
  goals: Goal[];
  settings?: Settings | null;
  defaultDate?: string;
  defaultTime?: string;
};

type FormState = {
  title: string;
  date: string;
  time: string;
  endTime: string;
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

function initialState(
  task: Task | null | undefined,
  defaultDate?: string,
  defaultTime?: string,
): FormState {
  return {
    title: task?.title ?? "",
    date: task?.date ?? defaultDate ?? "",
    time: task?.time ?? defaultTime ?? "",
    endTime: task?.end_time ?? "",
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
    travel: task?.travel ? String(task.travel) : "",
    supervision: task?.supervision ? String(task.supervision) : "",
    marginMode: task?.margin_mode ?? "minutes",
    marginValue: task?.margin_value ? String(task.margin_value) : "",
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

const QUADRANT_ACTIONS: Record<string, string> = {
  IU: "Faire maintenant",
  IpU: "Planifier",
  pIU: "Déléguer",
  pIpU: "Abandonner",
};

const REMINDER_PRESETS = [5, 10, 30, 60, 1440];

function Section({
  title,
  children,
  hint,
}: {
  title: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <section className="rounded-xl border border-lid-ink/8 bg-white/60 p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-lid-muted">
          {title}
        </h3>
        {hint ? <span className="text-[11px] text-lid-muted/80">{hint}</span> : null}
      </div>
      {children}
    </section>
  );
}

export function TaskForm({
  open,
  onClose,
  onSaved,
  task = null,
  goals,
  settings,
  defaultDate,
  defaultTime,
}: Props) {
  const [form, setForm] = useState<FormState>(() =>
    initialState(task, defaultDate, defaultTime),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(initialState(task, defaultDate, defaultTime));
      setError(null);
    }
  }, [open, task, defaultDate, defaultTime]);

  const reminderList = useMemo(
    () =>
      form.reminders
        .split(/[,;\s]+/)
        .map((value) => value.trim())
        .filter(Boolean)
        .map(Number)
        .filter((value) => Number.isFinite(value) && value >= 0),
    [form.reminders],
  );

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleReminder(minutes: number) {
    const next = reminderList.includes(minutes)
      ? reminderList.filter((value) => value !== minutes)
      : [...reminderList, minutes].sort((a, b) => a - b);
    update("reminders", next.join(", "));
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
      end_time: form.allDay ? null : form.endTime || null,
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
      reminder_delays: reminderList,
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
      description={
        task
          ? "Ajustez le créneau, le quadrant ou les rappels."
          : "Quelques secondes suffisent pour poser une priorité."
      }
      wide
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Titre de l'activité">
          <Input
            required
            autoFocus
            maxLength={500}
            placeholder="Ex. Rédiger la note de veille"
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            className="h-11 text-[15px] font-medium"
          />
        </Field>

        <Section title="Classement LiD" hint="Une seule décision à la fois">
          <div className="grid gap-2 sm:grid-cols-2">
            {QUADRANTS.map((item) => {
              const active = form.quadrant === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => update("quadrant", item.key)}
                  aria-pressed={active}
                  className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left transition-all ${
                    active
                      ? "border-transparent text-white shadow-sm"
                      : "border-lid-ink/10 bg-white text-lid-ink hover:border-lid-ink/25"
                  }`}
                  style={active ? { backgroundColor: item.color } : undefined}
                >
                  <span
                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold"
                    style={{
                      backgroundColor: active ? "rgba(255,255,255,.18)" : `${item.color}14`,
                      color: active ? "#fff" : item.color,
                    }}
                  >
                    {item.key}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold">
                      {item.label}
                    </span>
                    <span
                      className={`block text-[10px] ${
                        active ? "text-white/70" : "text-lid-muted"
                      }`}
                    >
                      {QUADRANT_ACTIONS[item.key]}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Créneau">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Date">
              <Input
                type="date"
                value={form.date}
                onChange={(event) => update("date", event.target.value)}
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
            <Field label="Début">
              <Input
                type="time"
                value={form.time}
                disabled={form.allDay}
                onChange={(event) => update("time", event.target.value)}
              />
            </Field>
            <Field label="Fin" hint="Facultatif">
              <Input
                type="time"
                value={form.endTime}
                disabled={form.allDay}
                onChange={(event) => update("endTime", event.target.value)}
              />
            </Field>
            <Field label="Échéance">
              <Input
                type="date"
                value={form.deadline}
                onChange={(event) => update("deadline", event.target.value)}
              />
            </Field>
            <div className="flex flex-col justify-end gap-2 pb-1">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-lid-ink/75">
                <input
                  type="checkbox"
                  checked={form.allDay}
                  onChange={(event) => update("allDay", event.target.checked)}
                />
                Toute la journée
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-lid-ink/75">
                <input
                  type="checkbox"
                  checked={form.unplanned}
                  onChange={(event) => update("unplanned", event.target.checked)}
                />
                Activité non planifiée
              </label>
            </div>
          </div>
        </Section>

        <Section title="Détails">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Réalisation">
              <Select
                value={form.result}
                onChange={(event) =>
                  update("result", event.target.value as TaskResult)
                }
              >
                {RESULTS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </Field>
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
            <Field label="Objectif lié">
              <Select
                value={form.goalId}
                onChange={(event) => update("goalId", event.target.value)}
              >
                <option value="">Aucun objectif</option>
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
              <div className="relative">
                <IconMapPin
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lid-muted"
                />
                <Input
                  maxLength={500}
                  className="pl-9"
                  placeholder="Bureau, visioconférence…"
                  value={form.location}
                  onChange={(event) => update("location", event.target.value)}
                />
              </div>
            </Field>
            <Field label="Délégué à">
              <Input
                maxLength={200}
                placeholder="Nom de la personne"
                value={form.delegateTo}
                onChange={(event) => update("delegateTo", event.target.value)}
              />
            </Field>
          </div>
        </Section>

        <Section title="Temps et rappels" hint="Marges, trajets, supervision">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Marge">
              <Input
                type="number"
                min={0}
                step="0.5"
                placeholder="0"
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
                placeholder="0"
                value={form.travel}
                onChange={(event) => update("travel", event.target.value)}
              />
            </Field>
            <Field label="Supervision (min)">
              <Input
                type="number"
                min={0}
                placeholder="0"
                value={form.supervision}
                onChange={(event) => update("supervision", event.target.value)}
              />
            </Field>
            <Field
              label="Rappels"
              className="sm:col-span-2"
              hint="Minutes avant le début"
            >
              <div className="flex flex-wrap gap-1.5">
                {REMINDER_PRESETS.map((minutes) => {
                  const active = reminderList.includes(minutes);
                  return (
                    <button
                      key={minutes}
                      type="button"
                      onClick={() => toggleReminder(minutes)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? "border-lid-blue bg-lid-blue text-white"
                          : "border-lid-ink/12 bg-white text-lid-muted hover:border-lid-blue/40 hover:text-lid-blue"
                      }`}
                    >
                      <IconClock size={12} />
                      {minutes >= 1440 ? "1 jour" : `${minutes} min`}
                    </button>
                  );
                })}
              </div>
              <Input
                className="mt-2"
                placeholder="Autres délais : 15, 45, 120…"
                value={form.reminders}
                onChange={(event) => update("reminders", event.target.value)}
              />
            </Field>
          </div>
        </Section>

        <Field label="Notes">
          <Textarea
            rows={3}
            maxLength={20000}
            placeholder="Contexte, points à préparer, lien utile…"
            value={form.notes}
            onChange={(event) => update("notes", event.target.value)}
          />
        </Field>

        <div className="flex flex-wrap gap-5 rounded-xl border border-lid-ink/8 bg-white/60 px-4 py-3 text-sm text-lid-ink/75">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={form.fixed}
              onChange={(event) => update("fixed", event.target.checked)}
            />
            Créneau fixe
          </label>
          {settings?.reminders ? (
            <span className="flex items-center gap-1.5 text-[11px] text-lid-muted">
              <IconSparkles size={13} />
              Rappels activés dans vos préférences
            </span>
          ) : null}
        </div>

        {!task ? (
          <Section title="Répétition" hint="Optionnel">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Fréquence">
                <Select
                  value={form.repeat}
                  onChange={(event) =>
                    update("repeat", event.target.value as FormState["repeat"])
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
          </Section>
        ) : task.series_id ? (
          <Field label="Portée de la modification">
            <Select
              value={form.scope}
              onChange={(event) =>
                update("scope", event.target.value as FormState["scope"])
              }
            >
              <option value="one">Cette occurrence uniquement</option>
              <option value="following">Cette occurrence et les suivantes</option>
              <option value="all">Toute la série</option>
            </Select>
          </Field>
        ) : null}

        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-lid-red/20 bg-lid-red/[0.05] px-3 py-2 text-sm text-lid-red"
          >
            {error}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-5 -mb-4 flex justify-end gap-2 border-t border-lid-ink/10 bg-lid-cream/95 px-5 py-3 backdrop-blur">
          <Button type="button" variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" loading={pending}>
            {task ? "Enregistrer les modifications" : "Créer l'activité"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
