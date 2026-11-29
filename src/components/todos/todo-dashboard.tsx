"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { trpc } from "@/lib/trpc/client";
import { ListSidebar } from "@/components/lists/list-sidebar";
import { TodoForm } from "@/components/todos/todo-form";
import { TodoList } from "@/components/todos/todo-list";
import { type TodoListItem } from "@/components/todos/todo-item";
import { TaskDetailDrawer } from "@/components/todos/task-detail-drawer";
import { KanbanBoard } from "@/components/todos/kanban/kanban-board";
import { ActivityTimeline } from "@/components/todos/activity/activity-timeline";
import { ViewSwitcher } from "@/components/todos/view-switcher";
import { TaskFilterBar, type TaskFilterState } from "@/components/todos/task-filter-bar";
import { TagManagerDialog } from "@/components/tags/tag-manager-dialog";
import { useListViewPreference } from "@/hooks/use-list-view-preference";
import { UserMenu } from "@/components/auth/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { ShareListDialog } from "@/components/sharing/share-list-dialog";
import { CollaboratorAvatarGroup } from "@/components/realtime/collaborator-avatar-group";
import { RealtimeStatusBadge } from "@/components/realtime/realtime-status-badge";
import { RealtimeActivityBanner } from "@/components/realtime/realtime-activity-banner";
import { useRealtimeBoard } from "@/hooks/use-realtime-board";
import { createClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ListTodo,
  Shield,
  Eye,
  Crown,
  Loader2,
  Tag as TagIcon,
  Search,
  X,
  Plus,
  Menu,
  SlidersHorizontal,
} from "lucide-react";

const initialFilters: TaskFilterState = {
  search: "",
  status: undefined,
  priority: undefined,
  dueFilter: "ALL",
  sortBy: "created",
  sortDirection: "desc",
  tagIds: undefined,
  tagOperator: "AND",
};

function TodoDashboardInner() {
  const searchParams = useSearchParams();
  const urlListId = searchParams.get("listId");
  const [selectedListId, setSelectedListId] = useState<string | null>(urlListId);
  const [filters, setFilters] = useState<TaskFilterState>(initialFilters);
  const [filteredCount, setFilteredCount] = useState<number | undefined>(undefined);
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false);
  const [isAddTaskFormOpen, setIsAddTaskFormOpen] = useState(false);
  const [quickTaskTitle, setQuickTaskTitle] = useState("");
  const [quickAddError, setQuickAddError] = useState<string | null>(null);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [selectedTodo, setSelectedTodo] = useState<TodoListItem | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [currentUser, setCurrentUser] = useState<{
    id: string;
    displayName?: string;
    avatarUrl?: string;
  } | null>(null);

  // Load current user for presence tracking
  useEffect(() => {
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          const meta = data.user.user_metadata || {};
          const displayName =
            meta.name || meta.full_name || data.user.email?.split("@")[0] || "User";
          setCurrentUser({
            id: data.user.id,
            displayName,
            avatarUrl: meta.avatar_url,
          });
        }
      });
    } catch {
      // Mock/test environment fallback
    }
  }, []);

  // Global Cmd/Ctrl+K shortcut to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const utils = trpc.useUtils();
  const { data: lists, isLoading } = trpc.todoList.list.useQuery();
  const { data: listTags = [] } = trpc.tag.listByList.useQuery(
    { listId: selectedListId! },
    { enabled: Boolean(selectedListId) }
  );
  const { data: activeTodos = [] } = trpc.todo.list.useQuery(
    {
      listId: selectedListId!,
      search: filters.search.trim() ? filters.search.trim() : undefined,
      priority: filters.priority,
      dueFilter: filters.dueFilter,
      sortBy: filters.sortBy,
      sortDirection: filters.sortDirection,
      tagIds: filters.tagIds && filters.tagIds.length > 0 ? filters.tagIds : undefined,
      tagOperator: filters.tagOperator,
    },
    { enabled: Boolean(selectedListId) }
  );
  const liveSelectedTodo = selectedTodo
    ? activeTodos.find((t) => t.id === selectedTodo.id) ?? selectedTodo
    : null;
  const { viewMode, setViewMode } = useListViewPreference(selectedListId);

  const activeList = lists?.find((l) => l.id === selectedListId);
  const effectiveRole = activeList?.effectiveRole ?? "OWNER";
  const isOwner = effectiveRole === "OWNER";
  const isReadOnly = effectiveRole === "VIEWER";
  const isEditor = effectiveRole === "EDITOR";

  const quickCreateMutation = trpc.todo.create.useMutation({
    onSuccess: async () => {
      setQuickTaskTitle("");
      setQuickAddError(null);
      if (selectedListId) {
        await Promise.all([
          utils.todo.list.invalidate({ listId: selectedListId }),
          utils.todoList.list.invalidate(),
          utils.activity.listByList.invalidate({ listId: selectedListId }),
        ]);
      }
    },
    onError: (err) => {
      setQuickAddError(err.message || "Failed to add task.");
    },
  });

  // Realtime board updates & presence
  const {
    status: realtimeStatus,
    collaborators,
    recentActivity,
    dismissActivity,
  } = useRealtimeBoard({
    listId: selectedListId,
    filters,
    currentUser,
    effectiveRole,
    activeView: viewMode,
  });

  // Automatically select first list or urlListId when lists are loaded
  useEffect(() => {
    if (lists && lists.length > 0) {
      if (urlListId && lists.some((l) => l.id === urlListId)) {
        setSelectedListId(urlListId);
      } else if (!selectedListId || !lists.some((l) => l.id === selectedListId)) {
        if (lists[0]) {
          setSelectedListId(lists[0].id);
        }
      }
    } else if (lists && lists.length === 0) {
      setSelectedListId(null);
    }
  }, [lists, selectedListId, urlListId]);

  const handleSelectList = (id: string) => {
    setSelectedListId(id);
    setSelectedTodo(null);
    setFilters(initialFilters);
    setQuickAddError(null);
  };

  const handleFilterChange = (updated: Partial<TaskFilterState>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
  };

  const handleResetFilters = () => {
    setFilters(initialFilters);
  };

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListId || isReadOnly) return;
    const trimmed = quickTaskTitle.trim();
    if (!trimmed) return;
    setQuickAddError(null);
    quickCreateMutation.mutate({
      listId: selectedListId,
      title: trimmed,
      status: "TODO",
      priority: "MEDIUM",
    });
  };

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0A0A0C]">
      {/* Desktop Sidebar */}
      <div className="hidden md:block shrink-0 sticky top-0 h-screen">
        <ListSidebar
          selectedListId={selectedListId}
          onSelectList={handleSelectList}
          activeNav="tasks"
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          footer={<UserMenu variant="sidebar" />}
        />
      </div>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] shadow-2xl">
            <ListSidebar
              selectedListId={selectedListId}
              onSelectList={handleSelectList}
              activeNav="tasks"
              onCloseMobile={() => setIsMobileSidebarOpen(false)}
              footer={<UserMenu variant="sidebar" />}
            />
          </div>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global Top Header */}
        <header className="sticky top-0 z-30 h-14 border-b border-neutral-200/80 dark:border-zinc-800 bg-white/95 dark:bg-[#111114]/95 backdrop-blur-xs px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0 max-w-md">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden h-8 w-8 shrink-0 text-neutral-600 dark:text-zinc-300"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </Button>

            {/* Global Search Bar */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <Input
                ref={searchInputRef}
                placeholder="Search tasks, lists, or tags..."
                value={filters.search}
                onChange={(e) => handleFilterChange({ search: e.target.value })}
                className="pl-8 pr-14 h-9 text-xs rounded-lg bg-neutral-100/70 dark:bg-zinc-900 border-neutral-200/80 dark:border-zinc-800 focus-visible:bg-white dark:focus-visible:bg-zinc-950 focus-visible:ring-orange-500/40"
                aria-label="Global search tasks"
              />
              {filters.search ? (
                <button
                  type="button"
                  onClick={() => handleFilterChange({ search: "" })}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-zinc-200"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-neutral-400">
                  ⌘K
                </kbd>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <RealtimeStatusBadge status={realtimeStatus} />
            <NotificationBell onSelectList={(id) => handleSelectList(id)} />
            <CollaboratorAvatarGroup
              collaborators={collaborators}
              currentUserId={currentUser?.id}
            />
            <div className="hidden sm:block">
              <UserMenu variant="compact" />
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-5xl w-full mx-auto space-y-5">
          {isLoading ? (
            <div className="space-y-4 pt-2">
              <div className="h-14 w-64 rounded-xl bg-neutral-200/60 dark:bg-zinc-900 animate-pulse" />
              <div className="h-10 w-full rounded-xl bg-neutral-200/60 dark:bg-zinc-900 animate-pulse" />
              <div className="h-48 w-full rounded-xl bg-neutral-200/60 dark:bg-zinc-900 animate-pulse" />
            </div>
          ) : activeList ? (
            <>
              {/* Workspace List Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white shadow-xs">
                    <ListTodo className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-zinc-50 truncate">
                        {activeList.name}
                      </h1>
                      {isOwner ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 text-orange-700 border-orange-200 bg-orange-50/70 dark:text-orange-300 dark:border-orange-500/30 dark:bg-orange-500/10 shrink-0 gap-1"
                        >
                          <Crown className="h-2.5 w-2.5" />
                          Owner
                        </Badge>
                      ) : isEditor ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 text-blue-700 border-blue-200 bg-blue-50/70 dark:text-blue-300 dark:border-blue-500/30 dark:bg-blue-500/10 shrink-0 gap-1"
                        >
                          <Shield className="h-2.5 w-2.5" />
                          Editor
                        </Badge>
                      ) : (
                        <Badge
                          variant="secondary"
                          className="text-[10px] px-1.5 py-0 shrink-0 gap-1"
                        >
                          <Eye className="h-2.5 w-2.5" />
                          Viewer
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
                      {activeList.taskCount}{" "}
                      {activeList.taskCount === 1 ? "task" : "tasks"} •{" "}
                      {isOwner ? "Private / Managed list" : "Shared list"}
                    </p>
                  </div>
                </div>

                {/* Right List Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                  <RealtimeActivityBanner
                    activity={recentActivity}
                    onDismiss={dismissActivity}
                  />

                  {isOwner && (
                    <ShareListDialog
                      listId={activeList.id}
                      listName={activeList.name}
                      initialIsOwner={isOwner}
                    />
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsTagManagerOpen(true)}
                    className="h-8 gap-1.5 text-xs border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417]"
                    title="Manage list tags and labels"
                    aria-label="Manage tags"
                  >
                    <TagIcon className="h-3.5 w-3.5 text-neutral-500" />
                    <span>Tags</span>
                  </Button>

                  {!isReadOnly && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setIsAddTaskFormOpen((prev) => !prev)}
                      className="h-8 gap-1.5 text-xs font-medium bg-orange-500 hover:bg-orange-600 text-white shadow-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Task</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Tag Manager Dialog */}
              <TagManagerDialog
                listId={activeList.id}
                listName={activeList.name}
                isReadOnly={isReadOnly}
                isOpen={isTagManagerOpen}
                onOpenChange={setIsTagManagerOpen}
              />

              {/* View Switcher Tabs */}
              <ViewSwitcher currentView={viewMode} onViewChange={setViewMode} />

              {/* Role Context Banners */}
              {isReadOnly && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-neutral-100 text-neutral-700 dark:bg-zinc-900 dark:text-zinc-300 text-xs border border-neutral-200 dark:border-zinc-800">
                  <Eye className="h-4 w-4 shrink-0 text-neutral-500 mt-0.5" />
                  <div>
                    <span className="font-semibold">Read-Only View:</span> You have view-only access to this shared list. Only the list owner and editors can add, edit, move, or delete tasks.
                  </div>
                </div>
              )}

              {isEditor && (
                <div className="flex items-center gap-2 p-2.5 rounded-xl bg-orange-50/70 text-orange-800 dark:bg-orange-500/10 dark:text-orange-300 text-xs border border-orange-200/80 dark:border-orange-500/20">
                  <Shield className="h-3.5 w-3.5 shrink-0 text-orange-600 dark:text-orange-400" />
                  <span>
                    <strong>Editor Access:</strong> You can add, edit, move, and complete tasks in this shared list.
                  </span>
                </div>
              )}

              {/* Filter Bar (Visible in List and Kanban views) */}
              {viewMode !== "activity" && (
                <section aria-label="Task search and filters">
                  <TaskFilterBar
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    onReset={handleResetFilters}
                    taskCount={filteredCount}
                    availableTags={listTags}
                    hideSearchInput
                  />
                </section>
              )}

              {/* Quick-Add Bar + Expandable Full Task Creation Form */}
              {!isReadOnly && viewMode !== "activity" && (
                <section aria-label={`Task creation for ${activeList.name}`} className="space-y-3">
                  <form
                    onSubmit={handleQuickAddSubmit}
                    className="flex items-center gap-2 rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] px-3.5 py-2 shadow-2xs focus-within:border-orange-400 focus-within:ring-2 focus-within:ring-orange-500/20 transition-all"
                  >
                    <Plus className="h-4 w-4 text-orange-500 shrink-0" />
                    <input
                      type="text"
                      placeholder="Add a task..."
                      value={quickTaskTitle}
                      onChange={(e) => setQuickTaskTitle(e.target.value)}
                      disabled={quickCreateMutation.isPending}
                      maxLength={255}
                      className="flex-1 bg-transparent text-sm text-neutral-900 dark:text-zinc-100 placeholder:text-neutral-400 focus:outline-none"
                      aria-label="Quick add task title"
                    />
                    {quickCreateMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin text-orange-500 shrink-0" />
                    )}
                    {quickTaskTitle.trim() && !quickCreateMutation.isPending && (
                      <Button
                        type="submit"
                        size="sm"
                        className="h-7 px-2.5 text-xs bg-orange-500 hover:bg-orange-600 text-white"
                      >
                        Add
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsAddTaskFormOpen((prev) => !prev)}
                      className="h-7 px-2 text-xs text-neutral-500 hover:text-neutral-800 dark:text-zinc-400 dark:hover:text-zinc-200 gap-1"
                      title="More task options (description, priority, due date, tags, recurrence)"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {isAddTaskFormOpen ? "Hide options" : "Options"}
                      </span>
                    </Button>
                  </form>

                  {quickAddError && (
                    <p className="text-xs text-red-600 dark:text-red-400 px-1">
                      {quickAddError}
                    </p>
                  )}

                  {isAddTaskFormOpen && (
                    <TodoForm
                      listId={activeList.id}
                      listName={activeList.name}
                      availableTags={listTags}
                      onManageTags={() => setIsTagManagerOpen(true)}
                    />
                  )}
                </section>
              )}

              {/* View Content (List View vs Kanban Board View vs Activity Timeline) */}
              <section aria-label={`Tasks in ${activeList.name} (${viewMode} view)`}>
                {viewMode === "list" ? (
                  <TodoList
                    listId={activeList.id}
                    isReadOnly={isReadOnly}
                    filters={filters}
                    onTaskCountChange={setFilteredCount}
                    selectedTodoId={liveSelectedTodo?.id ?? null}
                    onSelectTodo={(todo) => setSelectedTodo(todo)}
                  />
                ) : viewMode === "board" ? (
                  <KanbanBoard
                    listId={activeList.id}
                    isReadOnly={isReadOnly}
                    filters={filters}
                    onTaskCountChange={setFilteredCount}
                    onAddTask={() => setIsAddTaskFormOpen(true)}
                    selectedTodoId={liveSelectedTodo?.id ?? null}
                    onSelectTodo={(todo) => setSelectedTodo(todo)}
                  />
                ) : (
                  <ActivityTimeline listId={activeList.id} />
                )}
              </section>

              {/* Task Detail Drawer (shared across List & Kanban views) */}
              <TaskDetailDrawer
                todo={liveSelectedTodo}
                listId={activeList.id}
                isReadOnly={isReadOnly}
                isOpen={Boolean(liveSelectedTodo)}
                onClose={() => setSelectedTodo(null)}
              />
            </>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-neutral-200 bg-white dark:bg-[#141417] p-12 text-center dark:border-zinc-800">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400 mb-3">
                <ListTodo className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
                No active list selected
              </h3>
              <p className="mt-1 text-xs text-neutral-500 dark:text-zinc-400">
                Create a new list in the sidebar to start organizing your tasks.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export function TodoDashboard() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0A0C]">
          <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
        </div>
      }
    >
      <TodoDashboardInner />
    </React.Suspense>
  );
}
