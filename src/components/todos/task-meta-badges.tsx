import React from "react";
import { type TodoPriority, type TodoStatus } from "@/db/schema/todos";
import {
  isTodoOverdue,
  isTodoDueToday,
  formatCalendarDate,
  getLocalTodayDateString,
} from "@/lib/todo-utils";
import { AlertCircle, Calendar, Clock } from "lucide-react";

interface PriorityBadgeProps {
  priority: TodoPriority;
  className?: string;
}

const PRIORITY_LABELS: Record<TodoPriority, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export function PriorityBadge({ priority, className = "" }: PriorityBadgeProps) {
  let style =
    "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30";

  switch (priority) {
    case "URGENT":
      style =
        "bg-red-100 text-red-800 border-red-200 dark:bg-red-500/20 dark:text-red-300 dark:border-red-500/30 font-semibold";
      break;
    case "HIGH":
      style =
        "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30 font-medium";
      break;
    case "MEDIUM":
      style =
        "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 font-medium";
      break;
    case "LOW":
      style =
        "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30 font-medium";
      break;
  }

  return (
    <span
      className={`inline-flex items-center text-[11px] px-2 py-0.5 rounded-md border ${style} ${className}`}
      title={`Priority: ${PRIORITY_LABELS[priority]}`}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

interface DueDateBadgeProps {
  dueDate?: string | null;
  status: TodoStatus;
  clientToday?: string;
  className?: string;
}

export function DueDateBadge({
  dueDate,
  status,
  clientToday = getLocalTodayDateString(),
  className = "",
}: DueDateBadgeProps) {
  if (!dueDate) return null;

  const overdue = isTodoOverdue({ status, dueDate }, clientToday);
  const dueToday = isTodoDueToday({ dueDate }, clientToday);
  const formatted = formatCalendarDate(dueDate);
  const isDone = status === "DONE";

  if (isDone) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs text-neutral-400 dark:text-zinc-500 ${className}`}
        title={`Due: ${formatted} (Completed)`}
      >
        <Calendar className="h-3.5 w-3.5" />
        <span>{dueToday ? "Today" : formatted}</span>
      </span>
    );
  }

  if (overdue) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-md border bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30 ${className}`}
        title={`Overdue since ${formatted}`}
      >
        <AlertCircle className="h-3.5 w-3.5 text-red-500" />
        <span>Overdue ({formatted})</span>
      </span>
    );
  }

  if (dueToday) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-xs font-medium text-orange-600 dark:text-orange-400 ${className}`}
        title="Due today"
      >
        <Clock className="h-3.5 w-3.5" />
        <span>Today</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs text-neutral-500 dark:text-zinc-400 ${className}`}
      title={`Due: ${formatted}`}
    >
      <Calendar className="h-3.5 w-3.5" />
      <span>{formatted}</span>
    </span>
  );
}
