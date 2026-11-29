"use client";

import React, { useState, useMemo } from "react";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { type inferRouterOutputs } from "@trpc/server";
import { type AppRouter } from "@/server/api/root";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import {
  Trash2,
  Loader2,
  Calendar,
  AlertCircle,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Undo2,
  GripVertical,
} from "lucide-react";
import { type TodoStatusType } from "@/lib/validations/todo";
import { PriorityBadge, DueDateBadge } from "@/components/todos/task-meta-badges";
import { RecurrenceBadge } from "@/components/recurrence/recurrence-badge";
import { TagBadge } from "@/components/tags/tag-badge";
import { AttachmentCountBadge } from "@/components/todos/attachments/attachment-count-badge";

type RouterOutput = inferRouterOutputs<AppRouter>;
export type TodoListItem = RouterOutput["todo"]["list"][number];

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

interface KanbanCardProps {
  todo: TodoListItem;
  listId: string;
  isOverlay?: boolean;
  isReadOnly?: boolean;
  isSelected?: boolean;
  onSelect?: (todo: TodoListItem) => void;
  onMoveTask?: (id: string, status: TodoStatusType) => void;
}

export const KanbanCard = React.memo(function KanbanCard({
  todo,
  listId,
  isOverlay = false,
  isReadOnly = false,
  isSelected = false,
  onSelect,
  onMoveTask,
}: KanbanCardProps) {
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [failedTargetStatus, setFailedTargetStatus] = useState<TodoStatusType | null>(null);

  const utils = trpc.useUtils();

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: todo.id,
    data: { todo, currentStatus: todo.status },
    disabled: isOverlay || isReadOnly,
  });

  const deleteMutation = trpc.todo.delete.useMutation({
    onSuccess: async () => {
      setDeleteError(null);
      await Promise.all([
        utils.todo.list.invalidate({ listId }),
        utils.todoList.list.invalidate(),
      ]);
    },
    onError: (err) => {
      setDeleteError(err.message || "Failed to delete task. Please try again.");
    },
  });

  const updateStatusMutation = trpc.todo.updateStatus.useMutation({
    onSuccess: async () => {
      setStatusError(null);
      setFailedTargetStatus(null);
      await Promise.all([
        utils.todo.list.invalidate({ listId }),
        utils.todoList.list.invalidate(),
      ]);
    },
    onError: (err, variables) => {
      setStatusError(err.message || "Failed to move task. Please try again.");
      setFailedTargetStatus(variables.status);
    },
  });

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteError(null);
    deleteMutation.mutate({ id: todo.id });
  };

  const handleMoveTo = (e: React.MouseEvent, newStatus: TodoStatusType) => {
    e.stopPropagation();
    setStatusError(null);
    setFailedTargetStatus(null);
    if (onMoveTask) {
      onMoveTask(todo.id, newStatus);
      return;
    }
    updateStatusMutation.mutate({ id: todo.id, status: newStatus });
  };

  const handleRetryStatus = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (failedTargetStatus) {
      handleMoveTo(e, failedTargetStatus);
    }
  };

  const formattedDate = useMemo(
    () => DATE_FORMATTER.format(new Date(todo.createdAt)),
    [todo.createdAt]
  );

  const isDone = todo.status === "DONE";

  const dragStyle = transform && !isOverlay
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={dragStyle}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!isOverlay && onSelect) onSelect(todo);
      }}
      tabIndex={0}
      aria-label={`Task: ${todo.title}, status: ${todo.status}. Drag to change column or use action buttons.`}
      className={`group relative rounded-xl border bg-white p-3.5 shadow-2xs transition-colors dark:bg-[#141417] ${
        todo.status === "IN_PROGRESS"
          ? "border-l-[3px] border-l-orange-400 dark:border-l-orange-500"
          : isDone
          ? "border-l-[3px] border-l-emerald-500 dark:border-l-emerald-500"
          : ""
      } ${
        isSelected && !isOverlay
          ? "border-orange-300 bg-orange-50/70 dark:border-orange-500/50 dark:bg-orange-500/15 ring-1 ring-orange-300/60"
          : isOverlay
          ? "border-orange-300 dark:border-orange-500/60 shadow-lg rotate-1 cursor-grabbing scale-102 z-50 pointer-events-none"
          : isDragging
          ? "opacity-30 border-dashed border-neutral-300 dark:border-zinc-700"
          : isDone
          ? "border-neutral-200/70 dark:border-zinc-800/70 opacity-90 hover:border-emerald-300 dark:hover:border-emerald-500/40 cursor-grab active:cursor-grabbing"
          : "border-neutral-200/90 hover:border-orange-200 dark:border-zinc-800 dark:hover:border-orange-500/40 cursor-grab active:cursor-grabbing"
      }`}
    >
      {/* Header: Drag Indicator, Completed Check, Title & Delete Button */}
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {!isReadOnly && (
            <GripVertical
              className="h-3.5 w-3.5 text-neutral-300 dark:text-zinc-600 mt-0.5 shrink-0 group-hover:text-neutral-500 transition-colors"
              aria-hidden="true"
            />
          )}
          {isDone && (
            <span
              className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-500 text-white"
              aria-hidden="true"
            >
              <CheckCircle2 className="h-3 w-3" />
            </span>
          )}
          <h4
            className={`text-xs font-medium break-words select-none ${
              isDone
                ? "text-neutral-400 dark:text-zinc-500 line-through"
                : "text-neutral-900 dark:text-zinc-100"
            }`}
          >
            {todo.title}
          </h4>
        </div>

        {!isOverlay && !isReadOnly && (
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            onPointerDown={(e) => e.stopPropagation()}
            disabled={deleteMutation.isPending || updateStatusMutation.isPending}
            className="h-6 w-6 text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 dark:hover:text-red-400 -mr-1 -mt-1 shrink-0"
            title="Delete task"
            aria-label={`Delete task: ${todo.title}`}
          >
            {deleteMutation.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin text-red-500" />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
          </Button>
        )}
      </div>

      {/* Priority & Due Date Badges */}
      <div className="flex flex-wrap items-center gap-1.5 mt-1.5 pl-5 select-none">
        <PriorityBadge priority={todo.priority} />
        <DueDateBadge dueDate={todo.dueDate} status={todo.status} />
        {todo.recurrenceRuleId && (
          <RecurrenceBadge occurrenceNumber={todo.occurrenceNumber} />
        )}
        <AttachmentCountBadge count={todo.attachmentCount} />
      </div>

      {/* Tags Badges */}
      {todo.tags && todo.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 mt-1 pl-5 select-none">
          {todo.tags.map((tag) => (
            <TagBadge key={tag.id} tag={tag} size="sm" />
          ))}
        </div>
      )}

      {/* Description */}
      {todo.description && (
        <p
          className={`mt-1 pl-5 text-[11px] whitespace-pre-wrap break-words select-none ${
            isDone
              ? "text-neutral-400 dark:text-neutral-500"
              : "text-neutral-600 dark:text-neutral-400"
          }`}
        >
          {todo.description}
        </p>
      )}

      {/* Creation Date */}
      <div className="flex items-center gap-1.5 pt-2 pl-5 text-[10px] text-neutral-400 dark:text-neutral-500 select-none">
        <Calendar className="h-3 w-3" />
        <span>{formattedDate}</span>
      </div>

      {/* Status Update Error & Retry */}
      {!isOverlay && statusError && (
        <div className="mt-2 flex items-center justify-between rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-900/50">
          <div className="flex items-center gap-1 min-w-0">
            <AlertCircle className="h-3 w-3 flex-shrink-0 text-red-500" />
            <span className="truncate">{statusError}</span>
          </div>
          {failedTargetStatus && (
            <button
              type="button"
              onClick={handleRetryStatus}
              onPointerDown={(e) => e.stopPropagation()}
              disabled={updateStatusMutation.isPending}
              className="flex items-center gap-1 font-medium underline hover:no-underline ml-1.5 flex-shrink-0 text-[10px]"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Delete Error & Retry */}
      {!isOverlay && deleteError && (
        <div className="mt-2 flex items-center justify-between rounded-md bg-red-50 px-2 py-1 text-[11px] text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-900/50">
          <div className="flex items-center gap-1 min-w-0">
            <AlertCircle className="h-3 w-3 flex-shrink-0 text-red-500" />
            <span className="truncate">{deleteError}</span>
          </div>
          <button
            type="button"
            onClick={handleDelete}
            onPointerDown={(e) => e.stopPropagation()}
            disabled={deleteMutation.isPending}
            className="flex items-center gap-1 font-medium underline hover:no-underline ml-1.5 flex-shrink-0 text-[10px]"
          >
            <RotateCcw className="h-2.5 w-2.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Quick Status Transition Actions (Always accessible, preventing drag on pointer down) */}
      {!isOverlay && !isReadOnly && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-900 flex items-center justify-between gap-1 flex-wrap"
        >
          {todo.status === "TODO" && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleMoveTo(e, "IN_PROGRESS")}
                disabled={updateStatusMutation.isPending}
                className="h-6 px-2 text-[10px] gap-1 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-500/30 hover:bg-orange-50 dark:hover:bg-orange-500/15"
                title="Move to In Progress"
              >
                {updateStatusMutation.isPending ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                ) : (
                  <ArrowRight className="h-2.5 w-2.5" />
                )}
                <span>In Progress</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleMoveTo(e, "DONE")}
                disabled={updateStatusMutation.isPending}
                className="h-6 px-2 text-[10px] gap-1 text-green-700 dark:text-green-300 border-green-200 dark:border-green-900 hover:bg-green-50 dark:hover:bg-green-950/40 ml-auto"
                title="Mark as Done"
              >
                <CheckCircle2 className="h-2.5 w-2.5" />
                <span>Done</span>
              </Button>
            </>
          )}

          {todo.status === "IN_PROGRESS" && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleMoveTo(e, "TODO")}
                disabled={updateStatusMutation.isPending}
                className="h-6 px-2 text-[10px] gap-1 text-neutral-600 dark:text-neutral-400"
                title="Move back to To Do"
              >
                <ArrowLeft className="h-2.5 w-2.5" />
                <span>To Do</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleMoveTo(e, "DONE")}
                disabled={updateStatusMutation.isPending}
                className="h-6 px-2 text-[10px] gap-1 text-green-700 dark:text-green-300 border-green-200 dark:border-green-900 hover:bg-green-50 dark:hover:bg-green-950/40 ml-auto"
                title="Mark as Done"
              >
                <CheckCircle2 className="h-2.5 w-2.5" />
                <span>Done</span>
              </Button>
            </>
          )}

          {todo.status === "DONE" && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleMoveTo(e, "TODO")}
                disabled={updateStatusMutation.isPending}
                className="h-6 px-2 text-[10px] gap-1 text-neutral-600 dark:text-neutral-400"
                title="Reopen to To Do"
              >
                <Undo2 className="h-2.5 w-2.5" />
                <span>Reopen</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={(e) => handleMoveTo(e, "IN_PROGRESS")}
                disabled={updateStatusMutation.isPending}
                className="h-6 px-2 text-[10px] gap-1 text-orange-700 dark:text-orange-300 border-orange-200 dark:border-orange-500/30 hover:bg-orange-50 dark:hover:bg-orange-500/15 ml-auto"
                title="Move back to In Progress"
              >
                <ArrowLeft className="h-2.5 w-2.5" />
                <span>In Progress</span>
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
});
