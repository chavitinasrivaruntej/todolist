"use client";

import React, { useState, useMemo, useCallback, useRef } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensors,
  useSensor,
  closestCorners,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { trpc } from "@/lib/trpc/client";
import { KanbanColumn } from "@/components/todos/kanban/kanban-column";
import { KanbanCard, type TodoListItem } from "@/components/todos/kanban/kanban-card";
import { Button } from "@/components/ui/button";
import { type TodoStatusType, TODO_STATUSES } from "@/lib/validations/todo";
import { AlertCircle, RefreshCw, CheckSquare, X } from "lucide-react";
import type { TaskFilterState } from "@/components/todos/task-filter-bar";

interface KanbanBoardProps {
  listId: string;
  isReadOnly?: boolean;
  filters?: TaskFilterState;
  onTaskCountChange?: (count: number) => void;
  onAddTask?: (status: TodoStatusType) => void;
  selectedTodoId?: string | null;
  onSelectTodo?: (todo: TodoListItem) => void;
}

export function KanbanBoard({
  listId,
  isReadOnly = false,
  filters,
  onTaskCountChange,
  onAddTask,
  selectedTodoId,
  onSelectTodo,
}: KanbanBoardProps) {
  const [mobileTab, setMobileTab] = useState<TodoStatusType>("TODO");
  const [activeTodo, setActiveTodo] = useState<TodoListItem | null>(null);
  const [optimisticStatuses, setOptimisticStatuses] = useState<
    Record<string, TodoStatusType>
  >({});
  const [moveError, setMoveError] = useState<string | null>(null);

  const moveSeqRef = useRef<Map<string, number>>(new Map());
  const nextSeqRef = useRef(0);

  const utils = trpc.useUtils();

  const search = filters?.search?.trim() ? filters.search.trim() : undefined;
  const priority = filters?.priority;
  const dueFilter = filters?.dueFilter;
  const sortBy = filters?.sortBy;
  const sortDirection = filters?.sortDirection;
  const tagIds =
    filters?.tagIds && filters.tagIds.length > 0 ? filters.tagIds : undefined;
  const tagOperator = filters?.tagOperator;

  const queryInput = useMemo(
    () => ({
      listId,
      search,
      priority,
      dueFilter,
      sortBy,
      sortDirection,
      tagIds,
      tagOperator,
    }),
    [listId, search, priority, dueFilter, sortBy, sortDirection, tagIds, tagOperator]
  );

  const {
    data: todos,
    isLoading,
    isError,
    error,
    refetch,
  } = trpc.todo.list.useQuery(queryInput);

  React.useEffect(() => {
    if (todos && onTaskCountChange) {
      onTaskCountChange(todos.length);
    }
  }, [todos, onTaskCountChange]);

  const updateStatusMutation = trpc.todo.updateStatus.useMutation({
    onMutate: async (variables) => {
      // Cancel any outgoing refetches so they don't overwrite our optimistic update
      await utils.todo.list.cancel?.(queryInput);

      const seq = ++nextSeqRef.current;
      moveSeqRef.current.set(variables.id, seq);

      // Snapshot previous status for targeted per-task rollback
      const previousTodos = utils.todo.list.getData?.(queryInput);
      const previousTask =
        previousTodos?.find((t) => t.id === variables.id) ??
        todos?.find((t) => t.id === variables.id);

      // Update React Query cache immediately if available
      utils.todo.list.setData?.(queryInput, (old) =>
        old?.map((t) =>
          t.id === variables.id ? { ...t, status: variables.status } : t
        )
      );

      return {
        seq,
        previousStatus: previousTask?.status,
      };
    },
    onSuccess: (updatedTodo, variables, context) => {
      // Only apply if this is still the latest move for this task
      if (context && moveSeqRef.current.get(variables.id) !== context.seq) {
        return;
      }

      // Patch only the affected task in cache; do NOT refetch the entire board
      utils.todo.list.setData?.(queryInput, (old) =>
        old?.map((t) =>
          t.id === variables.id
            ? { ...t, ...(updatedTodo ?? {}), status: variables.status }
            : t
        )
      );

      setOptimisticStatuses((prev) => {
        if (!(variables.id in prev)) return prev;
        const next = { ...prev };
        delete next[variables.id];
        return next;
      });
    },
    onError: (err, variables, context) => {
      // Only roll back if no newer move for this task has superseded this one
      if (context && moveSeqRef.current.get(variables.id) !== context.seq) {
        return;
      }

      if (context?.previousStatus) {
        const prevStatus = context.previousStatus;
        utils.todo.list.setData?.(queryInput, (old) =>
          old?.map((t) =>
            t.id === variables.id ? { ...t, status: prevStatus } : t
          )
        );
      }

      setOptimisticStatuses((prev) => {
        if (!(variables.id in prev)) return prev;
        const next = { ...prev };
        delete next[variables.id];
        return next;
      });

      setMoveError(
        err.message || "Failed to update task status. Reverted to previous column."
      );
    },
  });

  const moveTaskOptimistic = useCallback(
    (taskId: string, targetStatus: TodoStatusType) => {
      setMoveError(null);
      // Synchronous optimistic UI update before async network/onMutate cycle
      setOptimisticStatuses((prev) => ({
        ...prev,
        [taskId]: targetStatus,
      }));
      updateStatusMutation.mutate({
        id: taskId,
        status: targetStatus,
      });
    },
    [updateStatusMutation]
  );

  // Configure accessible sensors:
  // - PointerSensor requires 8px drag distance so normal button clicks are never interrupted
  // - TouchSensor uses 200ms hold delay so vertical scrolling is not hijacked on mobile
  // - KeyboardSensor enables keyboard navigation for accessibility
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 6,
      },
    }),
    useSensor(KeyboardSensor)
  );

  const effectiveTodos = useMemo(() => {
    if (!todos) return [];
    const hasOptimistic = Object.keys(optimisticStatuses).length > 0;
    if (!hasOptimistic) return todos;
    return todos.map((t) => {
      const override = optimisticStatuses[t.id];
      return override && override !== t.status ? { ...t, status: override } : t;
    });
  }, [todos, optimisticStatuses]);

  const todoById = useMemo(() => {
    const map = new Map<string, TodoListItem>();
    for (const t of effectiveTodos) {
      map.set(t.id, t);
    }
    return map;
  }, [effectiveTodos]);

  const columns = useMemo(() => {
    const grouped: Record<TodoStatusType, TodoListItem[]> = {
      TODO: [],
      IN_PROGRESS: [],
      DONE: [],
    };
    for (const t of effectiveTodos) {
      grouped[t.status]?.push(t);
    }
    return grouped;
  }, [effectiveTodos]);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      const task = todoById.get(String(event.active.id)) ?? null;
      setActiveTodo(task);
    },
    [todoById]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveTodo(null);

      if (!over) return;

      // Target status can come from column droppable ID or data
      const targetStatus = (over.data.current?.status ?? over.id) as TodoStatusType;

      // Validate target is one of the valid statuses
      if (!TODO_STATUSES.includes(targetStatus)) return;

      const sourceTask = todoById.get(String(active.id));
      if (!sourceTask) return;

      // Only mutate if dropped on a different status column
      if (sourceTask.status !== targetStatus) {
        moveTaskOptimistic(sourceTask.id, targetStatus);
      }
    },
    [todoById, moveTaskOptimistic]
  );

  const handleDragCancel = useCallback(() => {
    setActiveTodo(null);
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-80 w-full animate-pulse rounded-xl border border-neutral-100 bg-neutral-50/80 dark:border-neutral-800/80 dark:bg-neutral-900/40"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-red-200 bg-red-50/40 p-6 text-center dark:border-red-900/40 dark:bg-red-950/20">
        <AlertCircle className="h-6 w-6 text-red-500 mb-1.5" />
        <h4 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
          Failed to load board tasks
        </h4>
        <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 max-w-sm">
          {error.message || "An unexpected error occurred while communicating with the server."}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="mt-3 gap-1.5 text-xs h-7"
        >
          <RefreshCw className="h-3 w-3" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  const totalTasks = effectiveTodos.length;

  if (totalTasks === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-200 p-8 text-center dark:border-neutral-800">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 mb-2 text-neutral-400">
          <CheckSquare className="h-4 w-4" />
        </div>
        <h4 className="text-xs font-medium text-neutral-900 dark:text-neutral-100">
          No tasks in this list yet
        </h4>
        <p className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
          Add a task above to populate your Kanban board columns.
        </p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="space-y-3">
        {moveError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="truncate">{moveError}</span>
            </div>
            <button
              type="button"
              onClick={() => setMoveError(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 hover:bg-red-100 dark:hover:bg-red-900/50 shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Mobile Column Navigation Tabs (visible only on mobile viewports < md) */}
        <div
          className="flex md:hidden items-center justify-between rounded-lg border border-neutral-200 bg-neutral-100/70 p-1 dark:border-neutral-800 dark:bg-neutral-900/60"
          role="tablist"
          aria-label="Kanban status column tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "TODO"}
            onClick={() => setMobileTab("TODO")}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all text-center ${
              mobileTab === "TODO"
                ? "bg-white text-neutral-900 shadow-xs dark:bg-neutral-800 dark:text-neutral-50 font-semibold"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400"
            }`}
          >
            To Do ({columns.TODO.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "IN_PROGRESS"}
            onClick={() => setMobileTab("IN_PROGRESS")}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all text-center ${
              mobileTab === "IN_PROGRESS"
                ? "bg-white text-orange-600 shadow-xs dark:bg-zinc-800 dark:text-orange-400 font-semibold"
                : "text-neutral-600 hover:text-neutral-900 dark:text-zinc-400"
            }`}
          >
            In Progress ({columns.IN_PROGRESS.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mobileTab === "DONE"}
            onClick={() => setMobileTab("DONE")}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all text-center ${
              mobileTab === "DONE"
                ? "bg-white text-green-700 shadow-xs dark:bg-neutral-800 dark:text-green-300 font-semibold"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400"
            }`}
          >
            Done ({columns.DONE.length})
          </button>
        </div>

        {/* Kanban Columns Grid (On desktop: 3-column grid; On mobile: shows active mobileTab column) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`md:block ${mobileTab === "TODO" ? "block" : "hidden"}`}>
            <KanbanColumn
              status="TODO"
              title="To Do"
              todos={columns.TODO}
              listId={listId}
              isReadOnly={isReadOnly}
              onAddTask={onAddTask}
              selectedTodoId={selectedTodoId}
              onSelectTodo={onSelectTodo}
              onMoveTask={moveTaskOptimistic}
            />
          </div>

          <div className={`md:block ${mobileTab === "IN_PROGRESS" ? "block" : "hidden"}`}>
            <KanbanColumn
              status="IN_PROGRESS"
              title="In Progress"
              todos={columns.IN_PROGRESS}
              listId={listId}
              isReadOnly={isReadOnly}
              onAddTask={onAddTask}
              selectedTodoId={selectedTodoId}
              onSelectTodo={onSelectTodo}
              onMoveTask={moveTaskOptimistic}
            />
          </div>

          <div className={`md:block ${mobileTab === "DONE" ? "block" : "hidden"}`}>
            <KanbanColumn
              status="DONE"
              title="Done"
              todos={columns.DONE}
              listId={listId}
              isReadOnly={isReadOnly}
              onAddTask={onAddTask}
              selectedTodoId={selectedTodoId}
              onSelectTodo={onSelectTodo}
              onMoveTask={moveTaskOptimistic}
            />
          </div>
        </div>
      </div>

      {/* Floating Drag Overlay */}
      <DragOverlay dropAnimation={null}>
        {activeTodo ? (
          <KanbanCard todo={activeTodo} listId={listId} isOverlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
