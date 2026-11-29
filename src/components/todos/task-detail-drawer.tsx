"use client";

import React, { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc/client";
import { type TodoListItem } from "@/components/todos/todo-item";
import {
  type TodoStatusType,
  type TodoPriorityType,
  TODO_STATUSES,
  TODO_PRIORITIES,
} from "@/lib/validations/todo";
import { TagBadge } from "@/components/tags/tag-badge";
import { TagSelector } from "@/components/tags/tag-selector";
import { TaskAttachmentsPanel } from "@/components/todos/attachments/task-attachments-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  X,
  Check,
  MoreHorizontal,
  Trash2,
  AlignLeft,
  Edit2,
  Repeat,
  History,
  Loader2,
  AlertCircle,
  Pause,
  Play,
  Unlink,
  StopCircle,
  Plus,
  Flag,
  Calendar,
  PlayCircle,
  Circle,
} from "lucide-react";

interface TaskDetailDrawerProps {
  todo: TodoListItem | null;
  listId: string;
  isReadOnly?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

const PRIORITY_LABELS: Record<TodoPriorityType, string> = {
  URGENT: "Urgent",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

function formatActivityText(action: string, metadata: Record<string, unknown>): string {
  switch (action) {
    case "TODO_CREATED":
      return "Task created";
    case "TODO_STATUS_CHANGED": {
      const next = String(metadata.newStatus ?? "");
      const label =
        next === "IN_PROGRESS" ? "In Progress" : next === "DONE" ? "Done" : "To Do";
      return `Status changed to ${label}`;
    }
    case "TODO_UPDATED":
      if (metadata.priorityChanged) {
        return `Priority changed to ${String(metadata.newPriority ?? "")}`;
      }
      if (metadata.dueDateChanged) {
        return metadata.newDueDate
          ? `Due date set to ${String(metadata.newDueDate)}`
          : "Due date cleared";
      }
      return "Task details updated";
    case "ATTACHMENT_UPLOADED":
      return `Attachment uploaded (${String(metadata.filename ?? "file")})`;
    case "ATTACHMENT_DELETED":
      return `Attachment deleted (${String(metadata.filename ?? "file")})`;
    case "RECURRING_OCCURRENCE_GENERATED":
      return `Recurring occurrence #${String(metadata.occurrenceNumber ?? "")} generated`;
    default:
      return action.replace(/_/g, " ").toLowerCase();
  }
}

export function TaskDetailDrawer({
  todo,
  listId,
  isReadOnly = false,
  isOpen,
  onClose,
}: TaskDetailDrawerProps) {
  const [titleDraft, setTitleDraft] = useState(todo?.title ?? "");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [descDraft, setDescDraft] = useState(todo?.description ?? "");
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [showTagEditor, setShowTagEditor] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  // Sync local drafts when selected todo changes
  useEffect(() => {
    if (todo) {
      setTitleDraft(todo.title);
      setDescDraft(todo.description ?? "");
      setIsEditingTitle(false);
      setIsEditingDesc(false);
      setShowTagEditor(false);
      setShowMoreMenu(false);
      setActionError(null);
    }
  }, [todo?.id, todo?.title, todo?.description]);

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const invalidateTodoQueries = async () => {
    await Promise.all([
      utils.todo.list.invalidate({ listId }),
      utils.todoList.list.invalidate(),
      utils.activity.listByList.invalidate({ listId }),
    ]);
  };

  const updateStatusMutation = trpc.todo.updateStatus.useMutation({
    onSuccess: async () => {
      setActionError(null);
      await invalidateTodoQueries();
    },
    onError: (err) => setActionError(err.message || "Failed to update status."),
  });

  const updateDetailsMutation = trpc.todo.updateDetails.useMutation({
    onSuccess: async () => {
      setActionError(null);
      setIsEditingTitle(false);
      setIsEditingDesc(false);
      await invalidateTodoQueries();
    },
    onError: (err) => setActionError(err.message || "Failed to save changes."),
  });

  const deleteMutation = trpc.todo.delete.useMutation({
    onSuccess: async () => {
      setActionError(null);
      await invalidateTodoQueries();
      onClose();
    },
    onError: (err) => setActionError(err.message || "Failed to delete task."),
  });

  // Recurrence details if todo belongs to a recurring series
  const recurrenceQuery = trpc.recurrence.getById.useQuery(
    { id: todo?.recurrenceRuleId ?? "" },
    { enabled: Boolean(isOpen && todo?.recurrenceRuleId) }
  );

  const pauseRecurrenceMutation = trpc.recurrence.pause.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.recurrence.getById.invalidate({ id: todo?.recurrenceRuleId ?? "" }),
        invalidateTodoQueries(),
      ]);
    },
    onError: (err) => setActionError(err.message || "Failed to pause recurrence."),
  });

  const resumeRecurrenceMutation = trpc.recurrence.resume.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.recurrence.getById.invalidate({ id: todo?.recurrenceRuleId ?? "" }),
        invalidateTodoQueries(),
      ]);
    },
    onError: (err) => setActionError(err.message || "Failed to resume recurrence."),
  });

  const endRecurrenceMutation = trpc.recurrence.end.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.recurrence.getById.invalidate({ id: todo?.recurrenceRuleId ?? "" }),
        invalidateTodoQueries(),
      ]);
    },
    onError: (err) => setActionError(err.message || "Failed to end recurrence."),
  });

  const detachRecurrenceMutation = trpc.recurrence.detach.useMutation({
    onSuccess: async () => {
      await invalidateTodoQueries();
    },
    onError: (err) => setActionError(err.message || "Failed to detach recurrence."),
  });

  // Activity timeline scoped to this task
  const activityQuery = trpc.activity.listByList.useQuery(
    { listId, limit: 50 },
    { enabled: Boolean(isOpen && listId && todo?.id) }
  );

  if (!isOpen || !todo) return null;

  const isDone = todo.status === "DONE";
  const taskActivities = (activityQuery.data?.items ?? []).filter(
    (item) => item.entityId === todo.id
  );

  const handleSaveTitle = () => {
    const trimmed = titleDraft.trim();
    if (!trimmed) {
      setTitleDraft(todo.title);
      setIsEditingTitle(false);
      return;
    }
    if (trimmed === todo.title) {
      setIsEditingTitle(false);
      return;
    }
    updateDetailsMutation.mutate({ id: todo.id, title: trimmed });
  };

  const handleSaveDescription = () => {
    const normalized = descDraft.trim() ? descDraft.trim() : null;
    if (normalized === (todo.description ?? null)) {
      setIsEditingDesc(false);
      return;
    }
    updateDetailsMutation.mutate({ id: todo.id, description: normalized });
  };

  const handleRemoveTag = (tagId: string) => {
    if (isReadOnly) return;
    const nextTagIds = (todo.tags ?? [])
      .filter((t) => t.id !== tagId)
      .map((t) => t.id);
    updateDetailsMutation.mutate({ id: todo.id, tagIds: nextTagIds });
  };

  const handleTagIdsChange = (nextTagIds: string[]) => {
    if (isReadOnly) return;
    updateDetailsMutation.mutate({ id: todo.id, tagIds: nextTagIds });
  };

  const rule = recurrenceQuery.data;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-drawer-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/25 dark:bg-black/50 backdrop-blur-[1px] transition-opacity"
        onClick={onClose}
      />

      {/* Slide-over Drawer Panel: full-screen on mobile, wider on tablet, ~44% on desktop */}
      <aside className="relative z-10 flex h-full w-full sm:w-[75vw] sm:max-w-[600px] lg:w-[44vw] lg:max-w-[660px] lg:min-w-[460px] flex-col bg-white dark:bg-[#141417] border-l border-neutral-200 dark:border-zinc-800 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-neutral-200/80 dark:border-zinc-800 shrink-0">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <button
              type="button"
              role="checkbox"
              aria-checked={isDone}
              aria-label={isDone ? "Mark task as to do" : "Mark task as done"}
              disabled={isReadOnly || updateStatusMutation.isPending}
              onClick={() =>
                updateStatusMutation.mutate({
                  id: todo.id,
                  status: isDone ? "TODO" : "DONE",
                })
              }
              className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                isDone
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "border-neutral-300 dark:border-zinc-600 bg-white dark:bg-zinc-950 hover:border-orange-400"
              } ${isReadOnly ? "opacity-60 cursor-default" : "cursor-pointer"}`}
            >
              {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
            </button>

            <div className="flex-1 min-w-0">
              {isEditingTitle && !isReadOnly ? (
                <div className="flex items-center gap-1.5">
                  <Input
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleSaveTitle();
                      } else if (e.key === "Escape") {
                        e.stopPropagation();
                        setTitleDraft(todo.title);
                        setIsEditingTitle(false);
                      }
                    }}
                    onBlur={handleSaveTitle}
                    autoFocus
                    maxLength={255}
                    className="h-8 text-base font-semibold"
                    aria-label="Edit task title"
                  />
                </div>
              ) : (
                <h2
                  id="task-drawer-title"
                  onClick={() => {
                    if (!isReadOnly) setIsEditingTitle(true);
                  }}
                  className={`text-lg font-bold tracking-tight break-words ${
                    isDone
                      ? "text-neutral-400 dark:text-zinc-500 line-through"
                      : "text-neutral-900 dark:text-zinc-50"
                  } ${!isReadOnly ? "cursor-text hover:text-orange-600 dark:hover:text-orange-400 transition-colors" : ""}`}
                  title={isReadOnly ? undefined : "Click to edit title"}
                >
                  {todo.title}
                </h2>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0 relative">
            {!isReadOnly && (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowMoreMenu((prev) => !prev)}
                  className="h-8 w-8 text-neutral-500 hover:text-neutral-800 dark:text-zinc-400 dark:hover:text-zinc-100"
                  aria-label="Task actions menu"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>

                {showMoreMenu && (
                  <div className="absolute right-8 top-9 w-40 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] shadow-lg p-1 z-30">
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate({ id: todo.id })}
                      disabled={deleteMutation.isPending}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{deleteMutation.isPending ? "Deleting..." : "Delete task"}</span>
                    </button>
                  </div>
                )}
              </>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="h-8 w-8 text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              aria-label="Close task details"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Scrollable Drawer Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {actionError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-500" />
              <span>{actionError}</span>
            </div>
          )}

          {/* Properties Grid: Status, Priority, Due Date, Tags */}
          <section
            aria-label="Task properties"
            className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-5 border-b border-neutral-200/80 dark:border-zinc-800"
          >
            {/* Status */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-neutral-400 dark:text-zinc-500">
                Status
              </label>
              <select
                value={todo.status}
                onChange={(e) =>
                  updateStatusMutation.mutate({
                    id: todo.id,
                    status: e.target.value as TodoStatusType,
                  })
                }
                disabled={isReadOnly || updateStatusMutation.isPending}
                className="h-8 w-full rounded-lg border border-orange-200/80 bg-orange-50/70 px-2 text-xs font-medium text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300 focus:outline-none"
                aria-label="Task status"
              >
                {TODO_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === "IN_PROGRESS" ? "In Progress" : s === "TODO" ? "To Do" : "Done"}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-neutral-400 dark:text-zinc-500">
                Priority
              </label>
              <select
                value={todo.priority}
                onChange={(e) =>
                  updateDetailsMutation.mutate({
                    id: todo.id,
                    priority: e.target.value as TodoPriorityType,
                  })
                }
                disabled={isReadOnly || updateDetailsMutation.isPending}
                className="h-8 w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2 text-xs font-medium text-neutral-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 focus:outline-none"
                aria-label="Task priority"
              >
                {TODO_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>

            {/* Due Date */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-neutral-400 dark:text-zinc-500">
                Due Date
              </label>
              <Input
                type="date"
                value={todo.dueDate ?? ""}
                onChange={(e) =>
                  updateDetailsMutation.mutate({
                    id: todo.id,
                    dueDate: e.target.value ? e.target.value : null,
                  })
                }
                disabled={isReadOnly || updateDetailsMutation.isPending}
                className="h-8 text-xs rounded-lg bg-neutral-50 dark:bg-zinc-900 border-neutral-200 dark:border-zinc-800"
                aria-label="Task due date"
              />
            </div>

            {/* Tags */}
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-neutral-400 dark:text-zinc-500">
                Tags
              </label>
              <div className="flex flex-wrap items-center gap-1 min-h-[32px]">
                {(todo.tags ?? []).map((tag) => (
                  <TagBadge
                    key={tag.id}
                    tag={tag}
                    size="sm"
                    onRemove={isReadOnly ? undefined : () => handleRemoveTag(tag.id)}
                  />
                ))}
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => setShowTagEditor((prev) => !prev)}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-neutral-200 dark:border-zinc-700 text-neutral-500 hover:border-orange-400 hover:text-orange-600 transition-colors"
                    title="Manage task tags"
                    aria-label="Add or edit tags"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </section>

          {showTagEditor && !isReadOnly && (
            <div className="rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50/70 dark:bg-zinc-900/50 p-3">
              <TagSelector
                listId={listId}
                selectedTagIds={(todo.tags ?? []).map((t) => t.id)}
                onChange={handleTagIdsChange}
              />
            </div>
          )}

          {/* Description Section */}
          <section className="space-y-2.5 pb-5 border-b border-neutral-200/80 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-zinc-100">
                <AlignLeft className="h-4 w-4 text-neutral-500" />
                <span>Description</span>
              </div>
              {!isReadOnly && !isEditingDesc && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditingDesc(true)}
                  className="h-7 px-2.5 text-xs gap-1"
                >
                  <Edit2 className="h-3 w-3" />
                  Edit
                </Button>
              )}
            </div>

            {isEditingDesc && !isReadOnly ? (
              <div className="space-y-2">
                <Textarea
                  value={descDraft}
                  onChange={(e) => setDescDraft(e.target.value)}
                  rows={4}
                  maxLength={1000}
                  placeholder="Add task details..."
                  className="text-xs resize-none"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDescDraft(todo.description ?? "");
                      setIsEditingDesc(false);
                    }}
                    className="h-7 px-2.5 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveDescription}
                    disabled={updateDetailsMutation.isPending}
                    className="h-7 px-3 text-xs bg-orange-500 hover:bg-orange-600 text-white"
                  >
                    {updateDetailsMutation.isPending ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800 bg-neutral-50/50 dark:bg-zinc-900/40 px-3.5 py-2.5 text-xs text-neutral-700 dark:text-zinc-300 whitespace-pre-wrap">
                {todo.description ? (
                  todo.description
                ) : (
                  <span className="text-neutral-400 dark:text-zinc-500 italic">
                    No description provided.
                  </span>
                )}
              </div>
            )}
          </section>

          {/* Attachments Section */}
          <section className="pb-5 border-b border-neutral-200/80 dark:border-zinc-800">
            <TaskAttachmentsPanel
              todoId={todo.id}
              listId={listId}
              isReadOnly={isReadOnly}
            />
          </section>

          {/* Recurrence Section */}
          <section className="space-y-2.5 pb-5 border-b border-neutral-200/80 dark:border-zinc-800">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-zinc-100">
                <Repeat className="h-4 w-4 text-neutral-500" />
                <span>Recurrence</span>
              </div>

              {!todo.recurrenceRuleId ? (
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-neutral-200 bg-neutral-50 text-neutral-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
                  Not recurring
                </span>
              ) : rule ? (
                <span
                  className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                    rule.status === "ACTIVE"
                      ? "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300"
                      : "border-neutral-200 bg-neutral-50 text-neutral-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
                  }`}
                >
                  {rule.status}
                </span>
              ) : null}
            </div>

            {todo.recurrenceRuleId && recurrenceQuery.isLoading ? (
              <div className="flex items-center gap-2 text-xs text-neutral-400 py-1">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading recurrence schedule...</span>
              </div>
            ) : todo.recurrenceRuleId && rule ? (
              <div className="rounded-xl border border-neutral-200/80 dark:border-zinc-800 bg-neutral-50/50 dark:bg-zinc-900/40 p-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-medium text-neutral-800 dark:text-zinc-200">
                    Every {rule.interval}{" "}
                    {rule.frequency === "DAILY"
                      ? "day(s)"
                      : rule.frequency === "WEEKLY"
                      ? "week(s)"
                      : rule.frequency === "MONTHLY"
                      ? "month(s)"
                      : "year(s)"}{" "}
                    • Occurrence #{todo.occurrenceNumber ?? 1}
                  </span>
                  {rule.nextDueDate && (
                    <span className="text-[11px] text-neutral-500 dark:text-zinc-400 inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Next: {rule.nextDueDate}
                    </span>
                  )}
                </div>

                {!isReadOnly && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {rule.status === "ACTIVE" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => pauseRecurrenceMutation.mutate({ id: rule.id })}
                        disabled={pauseRecurrenceMutation.isPending}
                        className="h-7 px-2.5 text-[11px] gap-1"
                      >
                        <Pause className="h-3 w-3" />
                        Pause
                      </Button>
                    )}
                    {rule.status === "PAUSED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => resumeRecurrenceMutation.mutate({ id: rule.id })}
                        disabled={resumeRecurrenceMutation.isPending}
                        className="h-7 px-2.5 text-[11px] gap-1"
                      >
                        <Play className="h-3 w-3" />
                        Resume
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => detachRecurrenceMutation.mutate({ todoId: todo.id })}
                      disabled={detachRecurrenceMutation.isPending}
                      className="h-7 px-2.5 text-[11px] gap-1"
                    >
                      <Unlink className="h-3 w-3" />
                      Detach task
                    </Button>
                    {rule.status !== "COMPLETED" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => endRecurrenceMutation.mutate({ id: rule.id })}
                        disabled={endRecurrenceMutation.isPending}
                        className="h-7 px-2.5 text-[11px] gap-1 text-red-600 hover:text-red-700"
                      >
                        <StopCircle className="h-3 w-3" />
                        End series
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-neutral-500 dark:text-zinc-400">
                Repeat schedule — Not recurring
              </p>
            )}
          </section>

          {/* Activity Timeline Section */}
          <section className="space-y-3" aria-label="Task activity timeline">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-900 dark:text-zinc-100">
              <History className="h-4 w-4 text-neutral-500" />
              <span>Activity</span>
            </div>

            {activityQuery.isLoading ? (
              <div className="flex items-center gap-2 text-xs text-neutral-400 py-2">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading activity...</span>
              </div>
            ) : taskActivities.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-zinc-400">
                No recent activity recorded for this task.
              </p>
            ) : (
              <ol className="relative space-y-4 pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-px before:bg-neutral-200 dark:before:bg-zinc-800">
                {taskActivities.map((item) => {
                  const icon =
                    item.action === "TODO_STATUS_CHANGED" ? (
                      <PlayCircle className="h-3.5 w-3.5 text-orange-500" />
                    ) : item.action === "TODO_UPDATED" ? (
                      <Flag className="h-3.5 w-3.5 text-amber-500" />
                    ) : item.action === "TODO_CREATED" ? (
                      <Plus className="h-3.5 w-3.5 text-neutral-500" />
                    ) : (
                      <Circle className="h-3 w-3 text-neutral-400" />
                    );

                  return (
                    <li key={item.id} className="relative flex items-start gap-2.5 text-xs">
                      <span className="absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-[#141417] border border-neutral-200 dark:border-zinc-800">
                        {icon}
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className="font-medium text-neutral-800 dark:text-zinc-200">
                          {formatActivityText(
                            item.action,
                            (item.metadata as Record<string, unknown>) ?? {}
                          )}
                        </p>
                        <p className="text-[11px] text-neutral-400 dark:text-zinc-500 mt-0.5">
                          {new Intl.DateTimeFormat("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          }).format(new Date(item.createdAt))}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </aside>
    </div>
  );
}
