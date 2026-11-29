"use client";

import React from "react";
import { useDroppable } from "@dnd-kit/core";
import { type TodoStatusType } from "@/lib/validations/todo";
import { KanbanCard, type TodoListItem } from "@/components/todos/kanban/kanban-card";
import { CheckCircle2, PlayCircle, Circle, Inbox, Plus } from "lucide-react";

interface KanbanColumnProps {
  status: TodoStatusType;
  title: string;
  todos: TodoListItem[];
  listId: string;
  isReadOnly?: boolean;
  onAddTask?: (status: TodoStatusType) => void;
  selectedTodoId?: string | null;
  onSelectTodo?: (todo: TodoListItem) => void;
  onMoveTask?: (id: string, status: TodoStatusType) => void;
}

function getStatusIcon(s: TodoStatusType) {
  switch (s) {
    case "TODO":
      return <Circle className="h-4 w-4 text-neutral-400 dark:text-zinc-500" />;
    case "IN_PROGRESS":
      return <PlayCircle className="h-4 w-4 text-orange-500 dark:text-orange-400" />;
    case "DONE":
      return <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
  }
}

function getColumnStyle(s: TodoStatusType, over: boolean) {
  if (over) {
    return "border-orange-400 bg-orange-50/70 dark:border-orange-500/60 dark:bg-orange-950/30 ring-2 ring-orange-400/30";
  }
  switch (s) {
    case "IN_PROGRESS":
      return "border-orange-200/70 bg-orange-50/40 dark:border-orange-500/20 dark:bg-orange-950/15";
    case "DONE":
      return "border-emerald-200/70 bg-emerald-50/40 dark:border-emerald-500/20 dark:bg-emerald-950/15";
    case "TODO":
    default:
      return "border-neutral-200/80 bg-neutral-100/60 dark:border-zinc-800 dark:bg-zinc-900/40";
  }
}

function getCountBadgeStyle(s: TodoStatusType) {
  switch (s) {
    case "IN_PROGRESS":
      return "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300";
    case "DONE":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300";
    case "TODO":
    default:
      return "bg-neutral-200/80 text-neutral-700 dark:bg-zinc-800 dark:text-zinc-300";
  }
}

function getAddButtonStyle(s: TodoStatusType) {
  switch (s) {
    case "IN_PROGRESS":
      return "text-orange-600 hover:bg-orange-100/70 dark:text-orange-400 dark:hover:bg-orange-500/15";
    case "DONE":
      return "text-emerald-700 hover:bg-emerald-100/70 dark:text-emerald-400 dark:hover:bg-emerald-500/15";
    case "TODO":
    default:
      return "text-neutral-600 hover:bg-neutral-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800";
  }
}

export const KanbanColumn = React.memo(function KanbanColumn({
  status,
  title,
  todos,
  listId,
  isReadOnly = false,
  onAddTask,
  selectedTodoId,
  onSelectTodo,
  onMoveTask,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { status },
  });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border p-3 min-h-[380px] max-h-[72vh] transition-colors duration-150 ${getColumnStyle(
        status,
        isOver
      )}`}
    >
      {/* Column Header */}
      <div className="flex items-center justify-between pb-3 mb-2.5 shrink-0">
        <div className="flex items-center gap-2">
          {getStatusIcon(status)}
          <h3 className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
            {title}
          </h3>
          <span
            className={`text-[11px] px-1.5 py-0.5 rounded-full font-semibold tabular-nums ${getCountBadgeStyle(
              status
            )}`}
          >
            {todos.length}
          </span>
        </div>
      </div>

      {/* Column Body / Tasks Stack */}
      <div className="flex-1 space-y-2.5 overflow-y-auto min-h-[100px] pr-0.5">
        {todos.length === 0 ? (
          <div
            className={`flex flex-col items-center justify-center h-44 rounded-xl border border-dashed p-4 text-center transition-colors ${
              isOver
                ? "border-orange-400 bg-orange-50/50 dark:border-orange-500/60 dark:bg-orange-950/20"
                : "border-neutral-300/70 dark:border-zinc-700/70"
            }`}
          >
            <Inbox className="h-5 w-5 text-neutral-300 dark:text-zinc-600 mb-1.5" />
            <p className="text-[11px] text-neutral-400 dark:text-zinc-500">
              {isOver ? `Drop to move to ${title}` : `No tasks ${title.toLowerCase()}`}
            </p>
          </div>
        ) : (
          todos.map((todo) => (
            <KanbanCard
              key={todo.id}
              todo={todo}
              listId={listId}
              isReadOnly={isReadOnly}
              isSelected={selectedTodoId === todo.id}
              onSelect={onSelectTodo}
              onMoveTask={onMoveTask}
            />
          ))
        )}
      </div>

      {/* Column Footer: + Add a task */}
      {!isReadOnly && onAddTask && (
        <button
          type="button"
          onClick={() => onAddTask(status)}
          className={`mt-2.5 flex items-center gap-1.5 w-full rounded-lg px-2.5 py-2 text-xs font-medium transition-colors shrink-0 ${getAddButtonStyle(
            status
          )}`}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add a task</span>
        </button>
      )}
    </div>
  );
});
