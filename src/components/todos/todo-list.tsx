"use client";

import React, { useEffect, useMemo } from "react";
import { trpc } from "@/lib/trpc/client";
import { TodoItem, type TodoListItem } from "@/components/todos/todo-item";
import { Button } from "@/components/ui/button";
import { CheckSquare, AlertCircle, RefreshCw } from "lucide-react";
import type { TaskFilterState } from "@/components/todos/task-filter-bar";

interface TodoListProps {
  listId: string;
  isReadOnly?: boolean;
  filters?: TaskFilterState;
  onTaskCountChange?: (count: number) => void;
  selectedTodoId?: string | null;
  onSelectTodo?: (todo: TodoListItem) => void;
}

export function TodoList({
  listId,
  isReadOnly = false,
  filters,
  onTaskCountChange,
  selectedTodoId,
  onSelectTodo,
}: TodoListProps) {
  const queryInput = {
    listId,
    search: filters?.search?.trim() ? filters.search.trim() : undefined,
    priority: filters?.priority,
    dueFilter: filters?.dueFilter,
    sortBy: filters?.sortBy,
    sortDirection: filters?.sortDirection,
    tagIds: filters?.tagIds && filters.tagIds.length > 0 ? filters.tagIds : undefined,
    tagOperator: filters?.tagOperator,
  };

  const {
    data: todos,
    isLoading,
    isError,
    error,
    refetch,
  } = trpc.todo.list.useQuery(queryInput);

  const statusFilter = filters?.status;
  const visibleTodos = useMemo(() => {
    if (!todos) return [];
    if (!statusFilter) return todos;
    return todos.filter((t) => t.status === statusFilter);
  }, [todos, statusFilter]);

  useEffect(() => {
    if (todos && onTaskCountChange) {
      onTaskCountChange(visibleTodos.length);
    }
  }, [todos, visibleTodos.length, onTaskCountChange]);

  if (isLoading) {
    return (
      <div className="space-y-2.5 pt-1">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-14 w-full animate-pulse rounded-xl border border-neutral-200/70 bg-white dark:border-zinc-800 dark:bg-[#141417]"
          />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-red-200 bg-red-50/40 p-6 text-center dark:border-red-900/40 dark:bg-red-950/20">
        <AlertCircle className="h-6 w-6 text-red-500 mb-1.5" />
        <h4 className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
          Failed to load tasks
        </h4>
        <p className="mt-1 text-xs text-neutral-500 dark:text-zinc-400 max-w-sm">
          {error.message || "An unexpected error occurred while communicating with the server."}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          className="mt-3 gap-1.5 text-xs h-8"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </Button>
      </div>
    );
  }

  if (!todos || visibleTodos.length === 0) {
    const isFiltered =
      Boolean(filters?.search?.trim()) ||
      Boolean(filters?.status) ||
      Boolean(filters?.priority) ||
      (filters?.dueFilter && filters.dueFilter !== "ALL") ||
      Boolean(filters?.tagIds && filters.tagIds.length > 0);

    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-white dark:border-zinc-800 dark:bg-[#141417] p-10 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400 mb-2.5">
          <CheckSquare className="h-5 w-5" />
        </div>
        <h4 className="text-sm font-medium text-neutral-900 dark:text-zinc-100">
          {isFiltered ? "No tasks matching filter criteria" : "No tasks in this list yet"}
        </h4>
        <p className="mt-1 text-xs text-neutral-500 dark:text-zinc-400">
          {isFiltered
            ? "Try resetting or adjusting your search and filter parameters."
            : "Add a task above to organize your work in this list."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {visibleTodos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          listId={listId}
          isReadOnly={isReadOnly}
          isSelected={selectedTodoId === todo.id}
          onSelect={onSelectTodo ? () => onSelectTodo(todo) : undefined}
        />
      ))}
    </div>
  );
}
