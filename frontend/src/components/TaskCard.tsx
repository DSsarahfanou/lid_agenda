"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { formatDate, minutesToHours, todayISO } from "@/lib/format";
import {
  QUADRANTS,
  RESULTS,
  quadrantOf,
  type Goal,
  type Task,
  type TaskResult,
} from "@/lib/types";
import { Badge } from "@/components/ui";
import { useConfirm } from "@/components/Confirm";
import { useToast } from "@/components/Toast";
import {
  IconCheck,
  IconClock,
  IconCopy,
  IconEdit,
  IconMapPin,
  IconTarget,
  IconTrash,
} from "@/components/Icons";

const RESULT_COLORS: Record<TaskResult, string> = {
  todo: "#667085",
  progress: "#0a3a9a",
  done: "#178a53",
  partial: "#b87d00",
  notdone: "#c62828",
};

const RESULT_ICONS: Record<TaskResult, string> = {
  todo: "○",
  progress: "◐",
  done: "✓",
  partial: "◑",
  notdone: "✕",
};

export function TaskCard({
  task,
  goals,
  onEdit,
  onChanged,
  compact = false,
}: {
  task: Task;
  goals: Goal[];
  onEdit: (task: Task) => void;
  onChanged: () => void;
  compact?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const confirm = useConfirm();
  const toast = useToast();
  const quadrant = QUADRANTS.find((item) => item.key === quadrantOf(task))!;
  const goal = goals.find((item) => item.id === task.goal_id);
  const overdue =
    task.date !== null &&
    task.date < todayISO() &&
    (task.result === "todo" || task.result === "progress");
  const timeRange = task.all_day
    ? "Journée"
    : task.time
      ? task.end_time
        ? `${task.time} – ${task.end_time}`
        : task.time
      : null;

  async function act(action: "duplicate" | "delete" | "result", result?: TaskResult) {
    if (action === "delete") {
      const accepted = await confirm({
        title: "Supprimer cette activité ?",
        message: `« ${task.title} » sera placée dans la corbeille et pourra être restaurée.`,
        confirmLabel: "Supprimer",
        tone: "danger",
      });
      if (!accepted) return;
    }

    setBusy(true);
    try {
      if (action === "duplicate") {
        await api(`/tasks/${task.id}/duplicate`, { method: "POST" });
        toast.success("Activité dupliquée.");
      } else if (action === "delete") {
        await api(`/tasks/${task.id}`, { method: "DELETE" });
        toast.success("Activité déplacée dans la corbeille.");
      } else {
        await api(`/tasks/${task.id}/result`, {
          method: "PATCH",
          body: JSON.stringify({ result }),
        });
        toast.success(
          result === "done"
            ? "Bravo, activité terminée."
            : "Réalisation mise à jour.",
        );
      }
      onChanged();
    } catch {
      toast.error("Action impossible. Réessayez.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className={`group relative overflow-hidden rounded-xl border bg-white/90 p-3 pl-4 transition-shadow hover:shadow-sm ${
        overdue ? "border-lid-red/25" : "border-lid-ink/8"
      } ${busy ? "opacity-60" : ""}`}
      style={{ borderLeft: `4px solid ${quadrant.color}` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(task)}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lid-blue/30"
        >
          <h3
            className={`truncate text-sm font-semibold ${
              task.result === "done" ? "text-lid-muted line-through" : ""
            }`}
          >
            {task.title}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-lid-muted">
            <span className={overdue ? "font-semibold text-lid-red" : ""}>
              {task.date ? formatDate(task.date) : "Sans date"}
              {overdue ? " · en retard" : ""}
            </span>
            {timeRange ? (
              <span className="inline-flex items-center gap-1">
                <IconClock size={11} />
                {timeRange}
              </span>
            ) : null}
            {task.duration ? <span>{minutesToHours(task.duration)}</span> : null}
            {task.location ? (
              <span className="inline-flex min-w-0 items-center gap-1">
                <IconMapPin size={11} />
                <span className="truncate">{task.location}</span>
              </span>
            ) : null}
          </p>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <Badge color={RESULT_COLORS[task.result]}>
            {RESULTS.find((item) => item.value === task.result)?.label}
          </Badge>
          {task.decision === "delegate" ? (
            <Badge color="#b87d00">Délégué</Badge>
          ) : null}
          {task.unplanned ? <Badge color="#667085">Imprévu</Badge> : null}
        </div>
      </div>

      {!compact && (goal || task.category || task.delegate_to) ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-lid-muted">
          {goal ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-lid-blue-soft px-2 py-0.5 font-medium text-lid-blue">
              <IconTarget size={11} />
              {goal.title}
            </span>
          ) : null}
          {task.category ? <span>{task.category}</span> : null}
          {task.delegate_to ? <span>Délégué à {task.delegate_to}</span> : null}
        </div>
      ) : null}

      <div className="mt-2.5 flex flex-wrap items-center gap-1 border-t border-lid-ink/5 pt-2 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        {(["todo", "progress", "done", "partial"] as TaskResult[]).map((result) => {
          const active = task.result === result;
          return (
            <button
              key={result}
              type="button"
              disabled={busy}
              onClick={() => act("result", result)}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                active
                  ? "bg-lid-ink text-white"
                  : "bg-lid-ink/[0.04] text-lid-ink/60 hover:bg-lid-ink/10"
              }`}
              aria-pressed={active}
            >
              <span aria-hidden="true">{RESULT_ICONS[result]}</span>
              {RESULTS.find((item) => item.value === result)?.label}
            </button>
          );
        })}
        <span className="mx-1 h-3.5 w-px bg-lid-ink/10" />
        <button
          type="button"
          disabled={busy}
          onClick={() => onEdit(task)}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-lid-ink/55 hover:bg-lid-ink/5"
        >
          <IconEdit size={12} />
          Modifier
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => act("duplicate")}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-lid-ink/55 hover:bg-lid-ink/5"
        >
          <IconCopy size={12} />
          Dupliquer
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => act("delete")}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-lid-red hover:bg-lid-red/5"
        >
          <IconTrash size={12} />
          Supprimer
        </button>
        {task.result !== "done" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => act("result", "done")}
            className="ml-auto inline-flex items-center gap-1 rounded-md bg-lid-green/10 px-2 py-1 text-[11px] font-semibold text-lid-green hover:bg-lid-green/15"
          >
            <IconCheck size={12} />
            Terminer
          </button>
        ) : null}
      </div>
    </article>
  );
}
