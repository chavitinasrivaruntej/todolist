"use client";

import React, { useState, useRef, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/client";
import type { AnalyticsRange } from "@/lib/validations/analytics";
import { ListSidebar } from "@/components/lists/list-sidebar";
import { VelocityChart } from "@/components/analytics/velocity-chart";
import { DistributionCards } from "@/components/analytics/distribution-cards";
import { UserMenu } from "@/components/auth/user-menu";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ListTodo,
  Download,
  RefreshCw,
  Loader2,
  Calendar,
  Info,
  Menu,
  Search,
  ChevronDown,
  TrendingUp,
  Target,
  Circle,
  FileSpreadsheet,
  FileJson,
} from "lucide-react";

const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

function CompletionRateRing({ rate }: { rate: number }) {
  const size = 128;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, rate));
  const dashLength = (clamped / 100) * circumference;

  return (
    <div className="relative h-32 w-32 shrink-0">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={`Current completion rate: ${clamped}%`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-orange-100 dark:stroke-orange-500/15"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F97316"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${dashLength} ${circumference}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-2xl font-bold text-neutral-900 dark:text-zinc-50 tabular-nums leading-none">
          {Math.round(clamped)}%
        </span>
        <span className="text-[11px] text-neutral-500 dark:text-zinc-400 mt-1">
          Completed
        </span>
      </div>
    </div>
  );
}

function AnalyticsDashboardInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialListId = searchParams.get("listId");

  const [selectedListId, setSelectedListId] = useState<string | null>(
    initialListId && initialListId.length > 0 ? initialListId : null
  );
  const [range, setRange] = useState<AnalyticsRange>("90d");
  const [exportingFormat, setExportingFormat] = useState<"csv" | "json" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target as Node)
      ) {
        setIsExportMenuOpen(false);
      }
    };
    if (isExportMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isExportMenuOpen]);

  const { data: lists = [] } = trpc.todoList.list.useQuery();

  const overviewQuery = trpc.analytics.getOverview.useQuery({
    listId: selectedListId,
  });

  const velocityQuery = trpc.analytics.getVelocity.useQuery({
    listId: selectedListId,
    range,
  });

  const isLoading = overviewQuery.isLoading || velocityQuery.isLoading;
  const isError = overviewQuery.isError || velocityQuery.isError;
  const overview = overviewQuery.data;
  const velocity = velocityQuery.data;

  const handleRetry = () => {
    overviewQuery.refetch();
    velocityQuery.refetch();
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(selectedListId ? `/?listId=${selectedListId}` : "/");
  };

  const handleExport = async (format: "csv" | "json") => {
    setIsExportMenuOpen(false);
    setExportError(null);
    setExportingFormat(format);
    try {
      const params = new URLSearchParams({ format });
      if (selectedListId) {
        params.set("listId", selectedListId);
      }

      const response = await fetch(`/api/exports/todos?${params.toString()}`, {
        method: "GET",
      });

      if (!response.ok) {
        let message = `Export failed (${response.status})`;
        try {
          const body = (await response.json()) as { error?: string };
          if (body.error) message = body.error;
        } catch {
          // Ignore non-JSON error body
        }
        setExportError(message);
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("Content-Disposition") ?? "";
      const filenameMatch = disposition.match(/filename="([^"]+)"/);
      const filename = filenameMatch?.[1] ?? `caize-todos-export.${format}`;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch {
      setExportError("Network error while downloading export.");
    } finally {
      setExportingFormat(null);
    }
  };

  const activeRangeLabel =
    RANGE_OPTIONS.find((o) => o.value === range)?.label ?? "Last 90 days";

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] dark:bg-[#0A0A0C]">
      {/* Desktop Sidebar */}
      <div className="hidden md:block shrink-0 sticky top-0 h-screen">
        <ListSidebar
          selectedListId={selectedListId}
          onSelectList={(id) => setSelectedListId(id)}
          activeNav="analytics"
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
              onSelectList={(id) => setSelectedListId(id)}
              activeNav="analytics"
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

            <form onSubmit={handleGlobalSearchSubmit} className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <Input
                placeholder="Search tasks, lists, or tags..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="pl-8 pr-12 h-9 text-xs rounded-lg bg-neutral-100/70 dark:bg-zinc-900 border-neutral-200/80 dark:border-zinc-800 focus-visible:bg-white dark:focus-visible:bg-zinc-950 focus-visible:ring-orange-500/40"
                aria-label="Global search"
              />
              <kbd className="hidden sm:inline-flex items-center gap-0.5 absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-neutral-400">
                ⌘K
              </kbd>
            </form>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <NotificationBell onSelectList={(id) => setSelectedListId(id)} />
            <div className="hidden sm:block">
              <UserMenu variant="compact" />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-5xl w-full mx-auto space-y-5">
          {/* Analytics Page Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white shadow-xs">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-zinc-50">
                  Analytics
                </h1>
                <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
                  Understand your productivity and task progress.
                </p>
              </div>
            </div>

            {/* Scope, Date Range & Export Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="analytics-list-scope"
                aria-label="Analytics list scope"
                value={selectedListId ?? ""}
                onChange={(e) =>
                  setSelectedListId(e.target.value ? e.target.value : null)
                }
                className="h-9 rounded-lg border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] px-3 text-xs font-medium text-neutral-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              >
                <option value="">All Lists</option>
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name} ({list.effectiveRole.toLowerCase()})
                  </option>
                ))}
              </select>

              <div className="relative flex items-center">
                <Calendar className="absolute left-2.5 h-3.5 w-3.5 text-neutral-400 pointer-events-none" />
                <select
                  aria-label="Reporting date range"
                  value={range}
                  onChange={(e) => setRange(e.target.value as AnalyticsRange)}
                  className="h-9 rounded-lg border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] pl-8 pr-3 text-xs font-medium text-neutral-800 dark:text-zinc-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                >
                  {RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Export Dropdown */}
              <div className="relative" ref={exportMenuRef}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsExportMenuOpen((prev) => !prev)}
                  disabled={exportingFormat !== null}
                  className="h-9 gap-1.5 text-xs font-medium border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417]"
                  aria-expanded={isExportMenuOpen}
                  aria-haspopup="menu"
                >
                  {exportingFormat !== null ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-500" />
                  ) : (
                    <Download className="h-3.5 w-3.5 text-neutral-500" />
                  )}
                  <span>
                    {exportingFormat ? `Exporting ${exportingFormat.toUpperCase()}...` : "Export"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-neutral-400" />
                </Button>

                {isExportMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-44 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] shadow-lg p-1 z-40"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleExport("csv")}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-700 dark:text-zinc-200 hover:bg-orange-50 hover:text-orange-700 dark:hover:bg-orange-500/15 dark:hover:text-orange-300 transition-colors"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-orange-500" />
                      Export CSV
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleExport("json")}
                      className="w-full flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-700 dark:text-zinc-200 hover:bg-orange-50 hover:text-orange-700 dark:hover:bg-orange-500/15 dark:hover:text-orange-300 transition-colors"
                    >
                      <FileJson className="h-3.5 w-3.5 text-orange-500" />
                      Export JSON
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {exportError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {exportError}
            </div>
          )}

          {/* Main Content States */}
          {isLoading ? (
            <div className="space-y-4" aria-busy="true" aria-label="Loading analytics">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 animate-pulse"
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 h-72 rounded-xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 animate-pulse" />
                <div className="h-72 rounded-xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 animate-pulse" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-48 rounded-xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : isError ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/60 dark:bg-red-950/20 p-8 text-center space-y-3"
            >
              <p className="text-sm font-medium text-red-700 dark:text-red-300">
                Unable to load analytics metrics.
              </p>
              <p className="text-xs text-red-600/80 dark:text-red-400/80">
                {overviewQuery.error?.message ||
                  velocityQuery.error?.message ||
                  "An unexpected error occurred."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRetry}
                className="gap-1.5"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </Button>
            </div>
          ) : overview && velocity ? (
            <>
              {/* Reporting Metadata Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-zinc-400 px-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-neutral-700 dark:text-zinc-300">
                    {overview.scope.type === "list"
                      ? `List: ${overview.scope.listName ?? "Selected List"}`
                      : `All Accessible Lists (${overview.scope.accessibleListCount})`}
                  </span>
                  <span>•</span>
                  <span>{activeRangeLabel}</span>
                  <span>•</span>
                  <span>Reporting Date: {overview.reportingDate} (UTC)</span>
                </div>
                {velocity.historicalCoverageStart && (
                  <span className="inline-flex items-center gap-1">
                    <Info className="h-3.5 w-3.5" />
                    Activity history available since{" "}
                    {velocity.historicalCoverageStart.slice(0, 10)} (UTC)
                  </span>
                )}
              </div>

              {/* Empty State */}
              {overview.totalTasks === 0 &&
              velocity.totalCreated === 0 &&
              velocity.totalCompletedEvents === 0 ? (
                <div className="rounded-xl border border-dashed border-neutral-300 dark:border-zinc-700 bg-white dark:bg-[#141417] p-12 text-center space-y-3">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <h2 className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
                    No task analytics data yet
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-zinc-400 max-w-md mx-auto">
                    Create and complete tasks in your lists to see current-state health metrics, weekly velocity trends, and distribution breakdowns.
                  </p>
                  <Link href="/">
                    <Button
                      size="sm"
                      className="mt-1 bg-orange-500 hover:bg-orange-600 text-white"
                    >
                      Go to Tasks
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* 4 KPI Summary Cards */}
                  <section
                    aria-label="Current-state task overview"
                    className="grid grid-cols-2 lg:grid-cols-4 gap-4"
                  >
                    <div className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-4 space-y-1.5 shadow-2xs">
                      <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-zinc-400">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400">
                          <ListTodo className="h-3.5 w-3.5" />
                        </span>
                        <span>Total Tasks</span>
                      </div>
                      <p className="text-2xl font-bold text-neutral-900 dark:text-zinc-50 tabular-nums">
                        {overview.totalTasks}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                        Current task count
                      </p>
                    </div>

                    <div className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-4 space-y-1.5 shadow-2xs">
                      <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-zinc-400">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </span>
                        <span>Completed</span>
                      </div>
                      <p className="text-2xl font-bold text-neutral-900 dark:text-zinc-50 tabular-nums">
                        {overview.completedTasks}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                        Tasks completed
                      </p>
                    </div>

                    <div className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-4 space-y-1.5 shadow-2xs">
                      <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-zinc-400">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400">
                          <Clock className="h-3.5 w-3.5" />
                        </span>
                        <span>Open Tasks</span>
                      </div>
                      <p className="text-2xl font-bold text-neutral-900 dark:text-zinc-50 tabular-nums">
                        {overview.openTasks}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                        Currently unfinished
                      </p>
                    </div>

                    <div className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-4 space-y-1.5 shadow-2xs">
                      <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-zinc-400">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" />
                        </span>
                        <span>Overdue</span>
                      </div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400 tabular-nums">
                        {overview.overdueTasks}
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                        Past their due date
                      </p>
                    </div>
                  </section>

                  {/* Middle Row: Weekly Task Velocity (2/3) + Completion Rate Donut (1/3) */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    <section
                      aria-labelledby="velocity-heading"
                      className="lg:col-span-2 rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-5 space-y-4 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-4 w-4 text-orange-500 shrink-0" />
                          <div>
                            <h2
                              id="velocity-heading"
                              className="text-sm font-semibold text-neutral-900 dark:text-zinc-100"
                            >
                              Weekly Task Velocity
                            </h2>
                            <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
                              Tasks created vs. tasks completed over time ({activeRangeLabel})
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] text-neutral-500 dark:text-zinc-400 tabular-nums">
                          Avg {velocity.averageWeeklyCompletions} / week
                        </span>
                      </div>

                      <VelocityChart weeks={velocity.weeks} timezone={velocity.timezone} />
                    </section>

                    {/* Completion Rate Card */}
                    <section
                      aria-labelledby="completion-rate-heading"
                      className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-5 flex flex-col justify-between gap-4 shadow-2xs"
                    >
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4 text-orange-500 shrink-0" />
                        <h2
                          id="completion-rate-heading"
                          className="text-sm font-semibold text-neutral-900 dark:text-zinc-100"
                        >
                          Completion Rate
                        </h2>
                      </div>

                      <div className="flex flex-row lg:flex-col xl:flex-row items-center justify-center gap-5 py-2">
                        <CompletionRateRing rate={overview.currentCompletionRate} />

                        <ul className="space-y-2.5 text-xs w-full max-w-[160px]">
                          <li className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-zinc-300">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              Completed
                            </span>
                            <strong className="text-neutral-900 dark:text-zinc-100 tabular-nums">
                              {overview.completedTasks}
                            </strong>
                          </li>
                          <li className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-zinc-300">
                              <Circle className="h-3.5 w-3.5 text-neutral-400" />
                              Open
                            </span>
                            <strong className="text-neutral-900 dark:text-zinc-100 tabular-nums">
                              {overview.openTasks}
                            </strong>
                          </li>
                          <li className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-zinc-300">
                              <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                              Overdue
                            </span>
                            <strong className="text-red-600 dark:text-red-400 tabular-nums">
                              {overview.overdueTasks}
                            </strong>
                          </li>
                        </ul>
                      </div>

                      <p className="text-[11px] text-neutral-400 dark:text-zinc-500 text-center">
                        Current-state completion ratio ({overview.currentCompletionRate}%)
                      </p>
                    </section>
                  </div>

                  {/* Status & Priority Donut Charts + Tag Breakdown */}
                  <DistributionCards
                    totalTasks={overview.totalTasks}
                    statusDistribution={overview.statusDistribution}
                    priorityDistribution={overview.priorityDistribution}
                    tagDistribution={overview.tagDistribution}
                  />
                </>
              )}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}

export function AnalyticsDashboard() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0A0C]">
          <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
        </div>
      }
    >
      <AnalyticsDashboardInner />
    </Suspense>
  );
}
