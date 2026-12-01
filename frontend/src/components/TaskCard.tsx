"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { formatDate, minutesToHours } from "@/lib/format";
import {
  QUADRANTS,
  RESULTS,
  quadrantOf,
  type Goal,
  type Task,
  type TaskResult,
} from "@/lib/types";
import { Badge } from "@/components/ui";

const RESULT_COLORS: Record<TaskResult, string> = {
  todo: "#6b6a66",
  progress: "#4672b9",
  done: "#287d70",
  partial: "#a66518",
  notdone: "#b3261e",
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
  const [, setError] = useState<string | null>(null);
  const quadrant = QUADRANTS.find((item) => item.key === quadrantOf(task))!;
  const goal = goals.find((item) => item.id === task.goal_id);

  async function act(action: "duplicate" | "delete" | "result", result?: TaskResult) {
    setBusy(true);
    setError(null);
    try {
      if (action === "duplicate") {
        await api(`/tasks/${task.id}/duplicate`, { method: "POST" });
      } else if (action === "delete") {
        if (!window.confirm("Supprimer cette activité ?")) {
          setBusy(false);
          return;
        }
        await api(`/tasks/${task.id}`, { method: "DELETE" });
      } else {
        await api(`/tasks/${task.id}/result`, {
          method: "PATCH",
          body: JSON.stringify({ result }),
        });
      }
      onChanged();
    } catch {
      setError("Action impossible.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className="group relative overflow-hidden rounded-xl border border-black/10 bg-white/80 p-3 pl-4"
      style={{ borderLeft: `4px solid ${quadrant.color}` }}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onEdit(task)}
          className="min-w-0 flex-1 text-left"
        >
          <h3 className="truncate text-sm font-semibold">{task.title}</h3>
          <p className="mt-0.5 text-xs text-black/50">
            {task.date ? formatDate(task.date) : "Sans date"}
            {task.all_day
              ? " · Journée"
              : task.time
                ? ` · ${task.time}`
                : ""}
            {task.duration ? ` · ${minutesToHours(task.duration)}` : ""}
            {task.location ? ` · ${task.location}` : ""}
          </p>
        </button>

        <div className="flex items-center gap-1">
          <Badge color={RESULT_COLORS[task.result]}>
            {RESULTS.find((item) => item.value === task.result)?.label}
          </Badge>
          {task.decision === "delegate" ? (
            <Badge color="#a66518">Délégué</Badge>
          ) : null}
          {task.unplanned ? <Badge color="#6b6a66">Non planifié</Badge> : null}
        </div>
      </div>

      {!compact && (goal || task.category || task.notes) ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-black/45">
          {goal ? <Badge color="#4672b9">{goal.title}</Badge> : null}
          {task.category ? <span>{task.category}</span> : null}
          {task.notes ? (
            <span className="line-clamp-1 max-w-full">{task.notes}</span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-2 flex flex-wrap items-center gap-1 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
        {(["todo", "progress", "done", "partial"] as TaskResult[]).map((result) => (
          <button
            key={result}
            type="button"
            disabled={busy}
            onClick={() => act("result", result)}
            className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${
              task.result === result
                ? "bg-black text-white"
                : "bg-black/[0.04] text-black/55 hover:bg-black/10"
            }`}
          >
            {RESULTS.find((item) => item.value === result)?.label}
          </button>
        ))}
        <span className="mx-1 h-3 w-px bg-black/10" />
        <button
          type="button"
          disabled={busy}
          onClick={() => act("duplicate")}
          className="rounded-md px-1.5 py-0.5 text-[11px] text-black/55 hover:bg-black/10"
        >
          Dupliquer
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => act("delete")}
          className="rounded-md px-1.5 py-0.5 text-[11px] text-red-700 hover:bg-red-50"
        >
          Supprimer
        </button>
      </div>
    </article>
  );
}
