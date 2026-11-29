"use client";

import React, { useState } from "react";
import { type inferRouterOutputs } from "@trpc/server";
import { type AppRouter } from "@/server/api/root";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Trash2,
  Loader2,
  AlertCircle,
  RotateCcw,
  Edit2,
  Check,
  X,
  Paperclip,
} from "lucide-react";
import {
  type TodoStatusType,
  type TodoPriorityType,
  TODO_STATUSES,
  TODO_PRIORITIES,
} from "@/lib/validations/todo";
import { PriorityBadge, DueDateBadge } from "@/components/todos/task-meta-badges";
import { RecurrenceBadge } from "@/components/recurrence/recurrence-badge";
import { TagBadge } from "@/components/tags/tag-badge";
import { TagSelector } from "@/components/tags/tag-selector";
import { AttachmentCountBadge } from "@/components/todos/attachments/attachment-count-badge";
import { TaskAttachmentsPanel } from "@/components/todos/attachments/task-attachments-panel";

type RouterOutput = inferRouterOutputs<AppRouter>;
export type TodoListItem = RouterOutput["todo"]["list"][number];

interface TodoItemProps {
  todo: TodoListItem;
  listId: string;
  isReadOnly?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
}

export function TodoItem({
  todo,
  listId,
  isReadOnly = false,
  isSelected = false,
  onSelect,
}: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(todo.title);
  const [editDescription, setEditDescription] = useState(todo.description || "");
  const [editPriority, setEditPriority] = useState<TodoPriorityType>(todo.priority);
  const [editDueDate, setEditDueDate] = useState<string>(todo.dueDate || "");
  const [editTagIds, setEditTagIds] = useState<string[]>(todo.tags?.map((t) => t.id) || []);

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [showAttachments, setShowAttachments] = useState(false);

  const utils = trpc.useUtils();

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
      await Promise.all([
        utils.todo.list.invalidate({ listId }),
        utils.todoList.list.invalidate(),
      ]);
    },
    onError: (err) => {
      setStatusError(err.message || "Failed to update status.");
    },
  });

  const updateDetailsMutation = trpc.todo.updateDetails.useMutation({
    onSuccess: async () => {
      setEditError(null);
      setIsEditing(false);
      await Promise.all([
        utils.todo.list.invalidate({ listId }),
        utils.todoList.list.invalidate(),
      ]);
    },
    onError: (err) => {
      setEditError(err.message || "Failed to save task details.");
    },
  });

  const handleDelete = () => {
    setDeleteError(null);
    deleteMutation.mutate({ id: todo.id });
  };

  const handleStatusChange = (newStatus: TodoStatusType) => {
    setStatusError(null);
    updateStatusMutation.mutate({ id: todo.id, status: newStatus });
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setEditError("Title cannot be empty.");
      return;
    }
    setEditError(null);
    updateDetailsMutation.mutate({
      id: todo.id,
      title: trimmedTitle,
      description: editDescription.trim() ? editDescription.trim() : null,
      priority: editPriority,
      dueDate: editDueDate ? editDueDate : null,
      tagIds: editTagIds,
    });
  };

  const handleCancelEdit = () => {
    setEditTitle(todo.title);
    setEditDescription(todo.description || "");
    setEditPriority(todo.priority);
    setEditDueDate(todo.dueDate || "");
    setEditTagIds(todo.tags?.map((t) => t.id) || []);
    setEditError(null);
    setIsEditing(false);
  };

  const isDone = todo.status === "DONE";

  const getStatusBadgeStyle = (status: TodoStatusType) => {
    switch (status) {
      case "DONE":
        return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30";
      case "IN_PROGRESS":
        return "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30";
      case "TODO":
      default:
        return "bg-neutral-100 text-neutral-700 border-neutral-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700";
    }
  };

  return (
    <div
      onClick={() => {
        if (!isEditing && onSelect) onSelect();
      }}
      className={`group rounded-xl border px-4 py-3 transition-colors ${
        onSelect && !isEditing ? "cursor-pointer" : ""
      } ${
        isSelected
          ? "border-orange-300 bg-orange-50/70 dark:border-orange-500/50 dark:bg-orange-500/15"
          : isDone
          ? "border-neutral-200/70 bg-neutral-50/60 dark:border-zinc-800/70 dark:bg-zinc-900/30"
          : "border-neutral-200/90 bg-white dark:border-zinc-800 dark:bg-[#141417] hover:border-orange-200 dark:hover:border-orange-500/40"
      }`}
    >
      {/* Inline Editing Form */}
      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              disabled={updateDetailsMutation.isPending}
              maxLength={255}
              className="text-xs h-8"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">
              Description
            </label>
            <Textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              disabled={updateDetailsMutation.isPending}
              rows={2}
              maxLength={1000}
              className="text-xs resize-none"
              placeholder="Add description..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                Priority
              </label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as TodoPriorityType)}
                disabled={updateDetailsMutation.isPending}
                className="h-8 w-full rounded border border-neutral-200 bg-white px-2 text-xs shadow-2xs focus-visible:outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100"
              >
                {TODO_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                Due Date
              </label>
              <Input
                type="date"
                value={editDueDate}
                onChange={(e) => setEditDueDate(e.target.value)}
                disabled={updateDetailsMutation.isPending}
                className="text-xs h-8"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-neutral-500 mb-1">
              Tags
            </label>
            <TagSelector
              listId={listId}
              selectedTagIds={editTagIds}
              onChange={setEditTagIds}
            />
          </div>

          {editError && (
            <p className="text-[11px] text-red-600 dark:text-red-400">{editError}</p>
          )}

          {/* Attachments Section in Edit Mode */}
          <TaskAttachmentsPanel
            todoId={todo.id}
            listId={listId}
            isReadOnly={isReadOnly}
          />

          <div className="flex justify-end gap-1.5 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              disabled={updateDetailsMutation.isPending}
              className="h-7 text-xs px-2"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateDetailsMutation.isPending || !editTitle.trim()}
              className="h-7 text-xs px-2"
            >
              {updateDetailsMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <>
                  <Check className="h-3.5 w-3.5 mr-1" />
                  Save
                </>
              )}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Left: Completion Checkbox + Title & Description */}
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <button
              type="button"
              role="checkbox"
              aria-checked={isDone}
              aria-label={isDone ? `Mark "${todo.title}" as to do` : `Mark "${todo.title}" as done`}
              disabled={isReadOnly || updateStatusMutation.isPending}
              onClick={(e) => {
                e.stopPropagation();
                handleStatusChange(isDone ? "TODO" : "DONE");
              }}
              className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition-colors ${
                isDone
                  ? "bg-orange-500 border-orange-500 text-white"
                  : "border-neutral-300 dark:border-zinc-600 bg-white dark:bg-zinc-950 hover:border-orange-400"
              } ${isReadOnly ? "opacity-60 cursor-default" : "cursor-pointer"}`}
            >
              {isDone && <Check className="h-3 w-3 stroke-[3]" />}
            </button>

            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h4
                  className={`text-sm font-medium break-words ${
                    isDone
                      ? "text-neutral-400 dark:text-zinc-500 line-through"
                      : "text-neutral-900 dark:text-zinc-100"
                  }`}
                >
                  {todo.title}
                </h4>

                {todo.recurrenceRuleId && (
                  <RecurrenceBadge occurrenceNumber={todo.occurrenceNumber} />
                )}
                <AttachmentCountBadge count={todo.attachmentCount} />
              </div>

              {todo.description && (
                <p
                  className={`text-xs whitespace-pre-wrap break-words ${
                    isDone
                      ? "text-neutral-400 dark:text-zinc-500"
                      : "text-neutral-500 dark:text-zinc-400"
                  }`}
                >
                  {todo.description}
                </p>
              )}
            </div>
          </div>

          {/* Right: Tags, Priority, Due Date, Status & Actions */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0 pl-7 sm:pl-0"
          >
            {todo.tags && todo.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                {todo.tags.map((tag) => (
                  <TagBadge key={tag.id} tag={tag} size="sm" />
                ))}
              </div>
            )}

            <PriorityBadge priority={todo.priority} />
            <DueDateBadge dueDate={todo.dueDate} status={todo.status} />

            {isReadOnly ? (
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${getStatusBadgeStyle(
                  todo.status
                )}`}
              >
                {todo.status === "IN_PROGRESS"
                  ? "In Progress"
                  : todo.status === "TODO"
                  ? "To Do"
                  : "Done"}
              </span>
            ) : (
              <select
                value={todo.status}
                onChange={(e) => handleStatusChange(e.target.value as TodoStatusType)}
                disabled={updateStatusMutation.isPending}
                className={`text-[11px] font-medium px-2 py-0.5 rounded-md border cursor-pointer focus:outline-none transition-colors ${getStatusBadgeStyle(
                  todo.status
                )}`}
                aria-label={`Change status for ${todo.title}`}
              >
                {TODO_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === "IN_PROGRESS"
                      ? "In Progress"
                      : s === "TODO"
                      ? "To Do"
                      : "Done"}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowAttachments(!showAttachments)}
                className={`h-7 w-7 transition-colors ${
                  showAttachments || (todo.attachmentCount && todo.attachmentCount > 0)
                    ? "text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/15"
                    : "text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200"
                }`}
                title={showAttachments ? "Hide attachments" : "View attachments"}
                aria-label={`Toggle attachments for: ${todo.title}`}
              >
                <Paperclip className="h-3.5 w-3.5" />
              </Button>

              {!isReadOnly && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setIsEditing(true)}
                    className="h-7 w-7 text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200"
                    title="Edit task"
                    aria-label={`Edit task: ${todo.title}`}
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleDelete}
                    disabled={deleteMutation.isPending}
                    className="h-7 w-7 text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 dark:hover:text-red-400 transition-colors"
                    title="Delete todo"
                    aria-label={`Delete todo: ${todo.title}`}
                  >
                    {deleteMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-red-500" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Expanded Attachments Panel in View Mode */}
      {!isEditing && showAttachments && (
        <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <TaskAttachmentsPanel
            todoId={todo.id}
            listId={listId}
            isReadOnly={isReadOnly}
          />
        </div>
      )}

      {/* Delete / Status Error Feedbacks */}
      {deleteError && (
        <div className="mt-2 flex items-center justify-between rounded-md bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-900/50">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-red-500" />
            <span>{deleteError}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="h-6 px-1.5 text-xs text-red-700 dark:text-red-300"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Retry
          </Button>
        </div>
      )}

      {statusError && (
        <div className="mt-2 flex items-center justify-between rounded-md bg-red-50 p-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300 border border-red-200 dark:border-red-900/50">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="h-3.5 w-3.5 text-red-500" />
            <span>{statusError}</span>
          </div>
        </div>
      )}
    </div>
  );
}
