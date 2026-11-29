"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  type TodoStatusType,
  type TodoPriorityType,
  type DueDateFilterType,
  type SortFieldType,
  type SortDirectionType,
  TODO_PRIORITIES,
} from "@/lib/validations/todo";
import { TagBadge } from "@/components/tags/tag-badge";
import { Search, X, ArrowUpDown, Tag as TagIcon } from "lucide-react";

export interface TaskFilterState {
  search: string;
  status?: TodoStatusType;
  priority?: TodoPriorityType;
  dueFilter: DueDateFilterType;
  sortBy: SortFieldType;
  sortDirection: SortDirectionType;
  tagIds?: string[];
  tagOperator?: "AND" | "OR";
}

interface TaskFilterBarProps {
  filters: TaskFilterState;
  onFilterChange: (updated: Partial<TaskFilterState>) => void;
  onReset: () => void;
  taskCount?: number;
  availableTags?: Array<{ id: string; name: string; color: string; listId?: string }>;
  hideSearchInput?: boolean;
}

export function TaskFilterBar({
  filters,
  onFilterChange,
  onReset,
  taskCount,
  availableTags = [],
  hideSearchInput = false,
}: TaskFilterBarProps) {
  const listTags = availableTags;

  const selectedTagIds = filters.tagIds || [];
  const selectedTags = listTags.filter((t) => selectedTagIds.includes(t.id));
  const availableTagsToAdd = listTags.filter((t) => !selectedTagIds.includes(t.id));

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    Boolean(filters.status) ||
    Boolean(filters.priority) ||
    filters.dueFilter !== "ALL" ||
    filters.sortBy !== "created" ||
    filters.sortDirection !== "desc" ||
    selectedTagIds.length > 0;

  const handleAddTagFilter = (tagId: string) => {
    if (!tagId) return;
    const nextTagIds = [...selectedTagIds, tagId];
    onFilterChange({ tagIds: nextTagIds });
  };

  const handleRemoveTagFilter = (tagId: string) => {
    const nextTagIds = selectedTagIds.filter((id) => id !== tagId);
    onFilterChange({ tagIds: nextTagIds.length > 0 ? nextTagIds : undefined });
  };

  const handleToggleTagOperator = () => {
    const nextOp = filters.tagOperator === "OR" ? "AND" : "OR";
    onFilterChange({ tagOperator: nextOp });
  };

  return (
    <div className="space-y-2.5">
      {/* Inline Filter & Sort Pill Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Input (shown inline unless synced with global header) */}
          {!hideSearchInput && (
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <Input
                placeholder="Search tasks by title or description..."
                value={filters.search}
                onChange={(e) => onFilterChange({ search: e.target.value })}
                className="pl-8 pr-7 h-8 text-xs rounded-lg bg-white dark:bg-[#141417] border-neutral-200 dark:border-zinc-800"
                aria-label="Search tasks"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => onFilterChange({ search: "" })}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {/* Status Filter Pill */}
          <select
            value={filters.status || "ALL"}
            onChange={(e) =>
              onFilterChange({
                status:
                  e.target.value === "ALL"
                    ? undefined
                    : (e.target.value as TodoStatusType),
              })
            }
            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
              filters.status
                ? "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300"
                : "border-neutral-200 bg-white text-neutral-700 dark:border-zinc-800 dark:bg-[#141417] dark:text-zinc-200"
            }`}
            aria-label="Filter by status"
          >
            <option value="ALL">All Tasks</option>
            <option value="TODO">To Do</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="DONE">Done</option>
          </select>

          {/* Priority Filter Pill */}
          <select
            value={filters.priority || "ALL"}
            onChange={(e) =>
              onFilterChange({
                priority:
                  e.target.value === "ALL"
                    ? undefined
                    : (e.target.value as TodoPriorityType),
              })
            }
            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
              filters.priority
                ? "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300"
                : "border-neutral-200 bg-white text-neutral-700 dark:border-zinc-800 dark:bg-[#141417] dark:text-zinc-200"
            }`}
            aria-label="Filter by priority"
          >
            <option value="ALL">Priority</option>
            {TODO_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Due Date Filter Pill */}
          <select
            value={filters.dueFilter}
            onChange={(e) =>
              onFilterChange({
                dueFilter: e.target.value as DueDateFilterType,
              })
            }
            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 ${
              filters.dueFilter !== "ALL"
                ? "border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300"
                : "border-neutral-200 bg-white text-neutral-700 dark:border-zinc-800 dark:bg-[#141417] dark:text-zinc-200"
            }`}
            aria-label="Filter by due date"
          >
            <option value="ALL">Due Date</option>
            <option value="OVERDUE">Overdue</option>
            <option value="TODAY">Due Today</option>
            <option value="THIS_WEEK">Due This Week</option>
            <option value="NO_DUE_DATE">No Due Date</option>
          </select>

          {/* Tag Filter Pill */}
          {listTags.length > 0 && availableTagsToAdd.length > 0 && (
            <div className="flex items-center">
              <label htmlFor="task-tag-filter-select" className="sr-only">
                Filter by tag
              </label>
              <select
                id="task-tag-filter-select"
                value=""
                onChange={(e) => {
                  if (e.target.value) handleAddTagFilter(e.target.value);
                }}
                className="h-8 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 dark:border-zinc-800 dark:bg-[#141417] dark:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40"
                aria-label="Filter by tag"
              >
                <option value="">Tags</option>
                {availableTagsToAdd.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Reset Filters */}
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onReset}
              className="h-8 px-2.5 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-500/10"
            >
              Reset filters
            </Button>
          )}
        </div>

        {/* Right: Count & Sort */}
        <div className="flex items-center gap-2.5 ml-auto">
          {taskCount !== undefined && (
            <span className="text-xs text-neutral-500 dark:text-zinc-400 tabular-nums">
              Showing {taskCount} {taskCount === 1 ? "task" : "tasks"}
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <label htmlFor="task-sort-select" className="sr-only">
              Sort Tasks
            </label>
            <ArrowUpDown className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
            <select
              id="task-sort-select"
              value={`${filters.sortBy}-${filters.sortDirection}`}
              onChange={(e) => {
                const [sortBy, sortDirection] = e.target.value.split("-") as [
                  SortFieldType,
                  SortDirectionType
                ];
                onFilterChange({ sortBy, sortDirection });
              }}
              className="h-8 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500/40 dark:border-zinc-800 dark:bg-[#141417] dark:text-zinc-200"
              aria-label="Sort tasks by"
            >
              <option value="created-desc">Newest first</option>
              <option value="created-asc">Oldest first</option>
              <option value="dueDate-asc">Due date: Earliest</option>
              <option value="dueDate-desc">Due date: Latest</option>
              <option value="priority-desc">Priority: High to Low</option>
              <option value="priority-asc">Priority: Low to High</option>
              <option value="title-asc">Title: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {/* Selected Tag Filter Chips Row */}
      {selectedTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[11px] font-medium text-neutral-400 flex items-center gap-1">
            <TagIcon className="h-3 w-3" />
            Active Tags:
          </span>
          {selectedTags.map((tag) => (
            <TagBadge
              key={tag.id}
              tag={tag}
              size="sm"
              onRemove={() => handleRemoveTagFilter(tag.id)}
            />
          ))}

          {selectedTags.length >= 2 && (
            <button
              type="button"
              onClick={handleToggleTagOperator}
              className="ml-1 inline-flex items-center rounded-md bg-orange-50 hover:bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:hover:bg-orange-500/25 dark:text-orange-300 px-2 py-0.5 text-[11px] font-semibold transition-colors"
              title="Click to toggle between AND (must match all) and OR (match any)"
              aria-label={`Tag filter operator: ${filters.tagOperator || "AND"}`}
            >
              Match: <span className="underline ml-1">{filters.tagOperator || "AND"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
