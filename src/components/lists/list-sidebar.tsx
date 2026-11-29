"use client";

import React, { useState } from "react";
import Link from "next/link";
import { type inferRouterOutputs } from "@trpc/server";
import { type AppRouter } from "@/server/api/root";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ListTodo,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  AlertTriangle,
  Loader2,
  Users,
  LogOut,
  CheckSquare,
  BarChart3,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type RouterOutput = inferRouterOutputs<AppRouter>;
export type TodoListItemType = RouterOutput["todoList"]["list"][number];

interface ListSidebarProps {
  selectedListId: string | null;
  onSelectList: (id: string) => void;
  activeNav?: "tasks" | "analytics";
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
  footer?: React.ReactNode;
}

export function ListSidebar({
  selectedListId,
  onSelectList,
  activeNav = "tasks",
  isCollapsed = false,
  onToggleCollapse,
  onCloseMobile,
  footer,
}: ListSidebarProps) {
  const [isCreating, setIsCreating] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [confirmDeleteList, setConfirmDeleteList] = useState<TodoListItemType | null>(null);
  const [confirmLeaveList, setConfirmLeaveList] = useState<TodoListItemType | null>(null);
  const [isSharedExpanded, setIsSharedExpanded] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const utils = trpc.useUtils();
  const { data: lists, isLoading } = trpc.todoList.list.useQuery();

  const createMutation = trpc.todoList.create.useMutation({
    onSuccess: async (newList) => {
      setNewListName("");
      setIsCreating(false);
      setErrorMessage(null);
      await utils.todoList.list.invalidate();
      onSelectList(newList.id);
      onCloseMobile?.();
    },
    onError: (err) => {
      setErrorMessage(err.message || "Failed to create list.");
    },
  });

  const renameMutation = trpc.todoList.rename.useMutation({
    onSuccess: async () => {
      setEditingListId(null);
      setEditingName("");
      setErrorMessage(null);
      await utils.todoList.list.invalidate();
    },
    onError: (err) => {
      setErrorMessage(err.message || "Failed to rename list.");
    },
  });

  const deleteMutation = trpc.todoList.delete.useMutation({
    onSuccess: async (_res, variables) => {
      setConfirmDeleteList(null);
      setErrorMessage(null);
      await utils.todoList.list.invalidate();
      if (selectedListId === variables.id && lists && lists.length > 1) {
        const remaining = lists.filter((l) => l.id !== variables.id);
        if (remaining[0]) {
          onSelectList(remaining[0].id);
        }
      }
    },
    onError: (err) => {
      setErrorMessage(err.message || "Failed to delete list.");
    },
  });

  const leaveMutation = trpc.sharing.leaveList.useMutation({
    onSuccess: async (_res, variables) => {
      setConfirmLeaveList(null);
      setErrorMessage(null);
      await utils.todoList.list.invalidate();
      if (selectedListId === variables.listId && lists && lists.length > 1) {
        const remaining = lists.filter((l) => l.id !== variables.listId);
        if (remaining[0]) {
          onSelectList(remaining[0].id);
        }
      }
    },
    onError: (err) => {
      setErrorMessage(err.message || "Failed to leave shared list.");
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    createMutation.mutate({ name: newListName.trim() });
  };

  const handleRenameSubmit = (id: string) => {
    if (!editingName.trim()) return;
    renameMutation.mutate({ id, name: editingName.trim() });
  };

  const handleDeleteClick = (list: TodoListItemType) => {
    if (list.taskCount > 0) {
      setConfirmDeleteList(list);
    } else {
      deleteMutation.mutate({ id: list.id, force: false });
    }
  };

  const handleListSelect = (id: string) => {
    onSelectList(id);
    onCloseMobile?.();
  };

  const ownedLists = lists?.filter((l) => l.effectiveRole === "OWNER") ?? [];
  const sharedLists = lists?.filter((l) => l.effectiveRole !== "OWNER") ?? [];

  return (
    <aside
      className={`flex flex-col h-full bg-white dark:bg-[#111114] border-r border-neutral-200 dark:border-zinc-800 transition-all duration-200 ${
        isCollapsed ? "w-16" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-14 px-3.5 border-b border-neutral-200/80 dark:border-zinc-800/80 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2.5 min-w-0"
          onClick={() => onCloseMobile?.()}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white shadow-xs">
            <Check className="h-4 w-4 stroke-[2.5]" />
          </div>
          {!isCollapsed && (
            <span className="text-sm font-bold tracking-tight text-neutral-900 dark:text-zinc-100 truncate">
              Caize Todo
            </span>
          )}
        </Link>

        {onToggleCollapse && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="hidden md:inline-flex h-7 w-7 text-neutral-400 hover:text-neutral-700 dark:text-zinc-500 dark:hover:text-zinc-200"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <ChevronsRight className="h-4 w-4" />
            ) : (
              <ChevronsLeft className="h-4 w-4" />
            )}
          </Button>
        )}

        {onCloseMobile && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCloseMobile}
            className="md:hidden h-7 w-7 text-neutral-500"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Primary Navigation */}
        <nav className="space-y-1" aria-label="Primary navigation">
          <Link
            href="/"
            onClick={() => onCloseMobile?.()}
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              activeNav === "tasks"
                ? "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
                : "text-neutral-600 dark:text-zinc-400 hover:bg-neutral-100 dark:hover:bg-zinc-900"
            }`}
            title="Tasks"
          >
            <CheckSquare
              className={`h-4 w-4 shrink-0 ${
                activeNav === "tasks"
                  ? "text-orange-500 dark:text-orange-400"
                  : "text-neutral-400 dark:text-zinc-500"
              }`}
            />
            {!isCollapsed && <span>Tasks</span>}
          </Link>

          <Link
            href={selectedListId ? `/analytics?listId=${selectedListId}` : "/analytics"}
            onClick={() => onCloseMobile?.()}
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
              activeNav === "analytics"
                ? "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400"
                : "text-neutral-600 dark:text-zinc-400 hover:bg-neutral-100 dark:hover:bg-zinc-900"
            }`}
            title="Analytics"
          >
            <BarChart3
              className={`h-4 w-4 shrink-0 ${
                activeNav === "analytics"
                  ? "text-orange-500 dark:text-orange-400"
                  : "text-neutral-400 dark:text-zinc-500"
              }`}
            />
            {!isCollapsed && <span>Analytics</span>}
          </Link>
        </nav>

        {!isCollapsed && (
          <>
            {errorMessage && (
              <div className="p-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg dark:bg-red-950/40 dark:text-red-300 dark:border-red-900">
                {errorMessage}
              </div>
            )}

            {/* Delete Confirmation Card for Lists with Tasks */}
            {confirmDeleteList && (
              <div className="p-3 text-xs rounded-xl bg-red-50 border border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300 space-y-2">
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Delete &quot;{confirmDeleteList.name}&quot;?</p>
                    <p className="text-[11px] mt-0.5 text-red-700 dark:text-red-400">
                      This list contains {confirmDeleteList.taskCount} task(s). Deleting it will permanently remove all tasks.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmDeleteList(null)}
                    className="h-6 px-2 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      deleteMutation.mutate({ id: confirmDeleteList.id, force: true })
                    }
                    disabled={deleteMutation.isPending}
                    className="h-6 px-2 text-xs"
                  >
                    {deleteMutation.isPending ? "Deleting..." : "Delete All"}
                  </Button>
                </div>
              </div>
            )}

            {/* Leave Confirmation Card for Shared Lists */}
            {confirmLeaveList && (
              <div className="p-3 text-xs rounded-xl bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-300 space-y-2">
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Leave &quot;{confirmLeaveList.name}&quot;?</p>
                    <p className="text-[11px] mt-0.5 text-amber-700 dark:text-amber-400">
                      You will lose access to this shared list until re-invited.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmLeaveList(null)}
                    className="h-6 px-2 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => leaveMutation.mutate({ listId: confirmLeaveList.id })}
                    disabled={leaveMutation.isPending}
                    className="h-6 px-2 text-xs"
                  >
                    {leaveMutation.isPending ? "Leaving..." : "Leave List"}
                  </Button>
                </div>
              </div>
            )}

            {/* ================= SECTION 1: MY LISTS ================= */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-2 py-1">
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-zinc-500">
                  My Lists
                </h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsCreating(!isCreating);
                    setErrorMessage(null);
                  }}
                  className="h-6 w-6 p-0 text-neutral-500 hover:text-orange-600 hover:bg-orange-50 dark:text-zinc-400 dark:hover:text-orange-400 dark:hover:bg-orange-500/10"
                  title="Create New List"
                  aria-label="Create New List"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>

              {/* Inline Create List Form */}
              {isCreating && (
                <form
                  onSubmit={handleCreateSubmit}
                  className="space-y-2 p-2 rounded-xl bg-neutral-50 dark:bg-zinc-900 border border-neutral-200 dark:border-zinc-800"
                >
                  <Input
                    placeholder="e.g. College, Habits..."
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    disabled={createMutation.isPending}
                    autoFocus
                    className="h-8 text-xs bg-white dark:bg-zinc-950"
                    maxLength={100}
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsCreating(false)}
                      className="h-6 px-2 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={createMutation.isPending || !newListName.trim()}
                      className="h-6 px-2.5 text-xs bg-orange-500 hover:bg-orange-600 text-white"
                    >
                      {createMutation.isPending ? "Adding..." : "Create"}
                    </Button>
                  </div>
                </form>
              )}

              {/* Owned Lists Navigation */}
              <nav className="space-y-0.5" aria-label="My Todo Lists">
                {isLoading ? (
                  <div className="space-y-1.5 pt-1">
                    {[1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-8 w-full rounded-lg bg-neutral-100 dark:bg-zinc-900 animate-pulse"
                      />
                    ))}
                  </div>
                ) : ownedLists.length === 0 ? (
                  <p className="text-xs text-neutral-400 px-2 py-1.5">
                    No owned lists yet.
                  </p>
                ) : (
                  ownedLists.map((list) => {
                    const isSelected = list.id === selectedListId;
                    const isEditing = list.id === editingListId;

                    if (isEditing) {
                      return (
                        <div
                          key={list.id}
                          className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-zinc-900"
                        >
                          <Input
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="h-7 text-xs bg-white dark:bg-zinc-950 flex-1"
                            autoFocus
                            maxLength={100}
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleRenameSubmit(list.id)}
                            className="h-7 w-7 text-emerald-600 hover:text-emerald-700"
                            title="Save"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditingListId(null)}
                            className="h-7 w-7 text-neutral-400"
                            title="Cancel"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={list.id}
                        className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                            : "text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100/80 dark:hover:bg-zinc-900"
                        }`}
                        onClick={() => handleListSelect(list.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            handleListSelect(list.id);
                          }
                        }}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <ListTodo
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isSelected
                                ? "text-orange-500 dark:text-orange-400"
                                : "text-neutral-400 dark:text-zinc-500"
                            }`}
                          />
                          <span className="truncate">{list.name}</span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                              isSelected
                                ? "bg-orange-100 text-orange-700 dark:bg-orange-500/25 dark:text-orange-300"
                                : "text-neutral-400 dark:text-zinc-500"
                            }`}
                          >
                            {list.taskCount}
                          </span>

                          <div
                            className={`flex items-center opacity-0 group-hover:opacity-100 transition-opacity ${
                              isSelected ? "opacity-100" : ""
                            }`}
                          >
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingListId(list.id);
                                setEditingName(list.name);
                              }}
                              className="h-6 w-6 text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200"
                              title="Rename list"
                              aria-label={`Rename list ${list.name}`}
                            >
                              <Edit2 className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteClick(list);
                              }}
                              disabled={deleteMutation.isPending}
                              className="h-6 w-6 text-neutral-400 hover:text-red-600"
                              title="Delete list"
                              aria-label={`Delete list ${list.name}`}
                            >
                              {deleteMutation.isPending && confirmDeleteList?.id === list.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </nav>
            </div>

            {/* ================= SECTION 2: SHARED WITH ME ================= */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setIsSharedExpanded((prev) => !prev)}
                className="w-full flex items-center justify-between px-2 py-1 text-left"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-zinc-500">
                  Shared with Me
                </span>
                {isSharedExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5 text-neutral-400" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                )}
              </button>

              {isSharedExpanded && (
                <nav className="space-y-0.5" aria-label="Shared Todo Lists">
                  {isLoading ? (
                    <div className="h-8 w-full rounded-lg bg-neutral-100 dark:bg-zinc-900 animate-pulse" />
                  ) : sharedLists.length === 0 ? (
                    <p className="text-xs text-neutral-400 px-2 py-1.5">
                      No shared lists yet.
                    </p>
                  ) : (
                    sharedLists.map((list) => {
                      const isSelected = list.id === selectedListId;

                      return (
                        <div
                          key={list.id}
                          className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-orange-50 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300"
                              : "text-neutral-700 dark:text-zinc-300 hover:bg-neutral-100/80 dark:hover:bg-zinc-900"
                          }`}
                          onClick={() => handleListSelect(list.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              handleListSelect(list.id);
                            }
                          }}
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            <Users
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isSelected
                                  ? "text-orange-500 dark:text-orange-400"
                                  : "text-neutral-400 dark:text-zinc-500"
                              }`}
                            />
                            <div className="flex flex-col min-w-0">
                              <span className="truncate">{list.name}</span>
                              <span className="text-[10px] font-normal text-neutral-400 dark:text-zinc-500">
                                {list.effectiveRole === "EDITOR" ? "Editor" : "Viewer"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {list.taskCount > 0 ? (
                              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-semibold text-white tabular-nums">
                                {list.taskCount}
                              </span>
                            ) : (
                              <span className="text-[10px] text-neutral-400 px-1">0</span>
                            )}

                            <div
                              className={`flex items-center opacity-0 group-hover:opacity-100 transition-opacity ${
                                isSelected ? "opacity-100" : ""
                              }`}
                            >
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmLeaveList(list);
                                }}
                                disabled={leaveMutation.isPending}
                                className="h-6 w-6 text-neutral-400 hover:text-amber-600"
                                title="Leave shared list"
                                aria-label={`Leave shared list ${list.name}`}
                              >
                                <LogOut className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </nav>
              )}
            </div>
          </>
        )}
      </div>

      {/* Optional Footer (User Profile & Sign-Out) */}
      {!isCollapsed && footer && (
        <div className="p-3 border-t border-neutral-200/80 dark:border-zinc-800/80 shrink-0">
          {footer}
        </div>
      )}
    </aside>
  );
}
