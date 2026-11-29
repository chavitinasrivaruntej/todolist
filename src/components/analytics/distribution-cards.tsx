"use client";

import React from "react";
import type {
  StatusDistributionItem,
  PriorityDistributionItem,
  TagDistributionItem,
} from "@/lib/validations/analytics";
import type { TodoPriority, TodoStatus } from "@/db/schema/todos";
import { Layers, Flag, Tag as TagIcon } from "lucide-react";

interface DistributionCardsProps {
  totalTasks: number;
  statusDistribution: StatusDistributionItem[];
  priorityDistribution: PriorityDistributionItem[];
  tagDistribution: TagDistributionItem[];
}

interface DonutSegment {
  label: string;
  count: number;
  pct: number;
  strokeColor: string;
  dotClass: string;
}

const STATUS_META: Record<
  TodoStatus,
  { label: string; strokeColor: string; dotClass: string }
> = {
  TODO: { label: "To Do", strokeColor: "#F97316", dotClass: "bg-orange-500" },
  IN_PROGRESS: { label: "In Progress", strokeColor: "#F59E0B", dotClass: "bg-amber-500" },
  DONE: { label: "Done", strokeColor: "#22C55E", dotClass: "bg-emerald-500" },
};

const PRIORITY_META: Record<
  TodoPriority,
  { label: string; strokeColor: string; dotClass: string }
> = {
  URGENT: { label: "Urgent", strokeColor: "#B91C1C", dotClass: "bg-red-700" },
  HIGH: { label: "High", strokeColor: "#EF4444", dotClass: "bg-red-500" },
  MEDIUM: { label: "Medium", strokeColor: "#F59E0B", dotClass: "bg-amber-500" },
  LOW: { label: "Low", strokeColor: "#22C55E", dotClass: "bg-emerald-500" },
};

const TAG_DOT_COLORS: Record<string, string> = {
  slate: "bg-slate-500",
  red: "bg-red-500",
  orange: "bg-orange-500",
  amber: "bg-amber-500",
  emerald: "bg-emerald-500",
  teal: "bg-teal-500",
  blue: "bg-blue-500",
  indigo: "bg-indigo-500",
  purple: "bg-purple-500",
  pink: "bg-pink-500",
};

function DonutChart({
  total,
  segments,
  ariaLabel,
}: {
  total: number;
  segments: DonutSegment[];
  ariaLabel: string;
}) {
  const size = 120;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;

  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="h-full w-full -rotate-90"
        role="img"
        aria-label={ariaLabel}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-neutral-100 dark:stroke-zinc-800"
        />
        {total > 0 &&
          segments.map((seg) => {
            if (seg.count <= 0) return null;
            const fraction = seg.count / total;
            const dashLength = fraction * circumference;
            const dashOffset = -cumulativeFraction * circumference;
            cumulativeFraction += fraction;

            return (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.strokeColor}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dashLength} ${circumference}`}
                strokeDashoffset={dashOffset}
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-lg font-bold text-neutral-900 dark:text-zinc-50 tabular-nums leading-none">
          {total}
        </span>
        <span className="text-[10px] text-neutral-500 dark:text-zinc-400 mt-0.5">
          Tasks
        </span>
      </div>
    </div>
  );
}

export function DistributionCards({
  totalTasks,
  statusDistribution,
  priorityDistribution,
  tagDistribution,
}: DistributionCardsProps) {
  const statusSegments: DonutSegment[] = statusDistribution.map((item) => {
    const meta = STATUS_META[item.status];
    const pct = totalTasks > 0 ? Math.round((item.count / totalTasks) * 100) : 0;
    return {
      label: meta.label,
      count: item.count,
      pct,
      strokeColor: meta.strokeColor,
      dotClass: meta.dotClass,
    };
  });

  const prioritySegments: DonutSegment[] = priorityDistribution.map((item) => {
    const meta = PRIORITY_META[item.priority];
    const pct = totalTasks > 0 ? Math.round((item.count / totalTasks) * 100) : 0;
    return {
      label: meta.label,
      count: item.count,
      pct,
      strokeColor: meta.strokeColor,
      dotClass: meta.dotClass,
    };
  });

  const maxTagCount = Math.max(1, ...tagDistribution.map((t) => t.count));

  return (
    <div className="space-y-4">
      {/* Status & Priority Donut Charts Side by Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Status Distribution */}
        <section
          className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-5 space-y-4 shadow-2xs"
          aria-labelledby="status-dist-heading"
        >
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-orange-500" />
            <h3
              id="status-dist-heading"
              className="text-sm font-semibold text-neutral-900 dark:text-zinc-100"
            >
              Status Distribution
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <DonutChart
              total={totalTasks}
              segments={statusSegments}
              ariaLabel="Status distribution donut chart"
            />
            <ul className="flex-1 w-full space-y-2.5">
              {statusSegments.map((seg) => (
                <li
                  key={seg.label}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2 text-neutral-700 dark:text-zinc-300 font-medium">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${seg.dotClass}`}
                      aria-hidden="true"
                    />
                    {seg.label}
                  </span>
                  <span className="text-neutral-900 dark:text-zinc-100 font-semibold tabular-nums">
                    {seg.count}{" "}
                    <span className="text-neutral-400 dark:text-zinc-500 font-normal">
                      ({seg.pct}%)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Priority Distribution */}
        <section
          className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-5 space-y-4 shadow-2xs"
          aria-labelledby="priority-dist-heading"
        >
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-orange-500" />
            <h3
              id="priority-dist-heading"
              className="text-sm font-semibold text-neutral-900 dark:text-zinc-100"
            >
              Priority Distribution
            </h3>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <DonutChart
              total={totalTasks}
              segments={prioritySegments}
              ariaLabel="Priority distribution donut chart"
            />
            <ul className="flex-1 w-full space-y-2">
              {prioritySegments.map((seg) => (
                <li
                  key={seg.label}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="inline-flex items-center gap-2 text-neutral-700 dark:text-zinc-300 font-medium">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${seg.dotClass}`}
                      aria-hidden="true"
                    />
                    {seg.label}
                  </span>
                  <span className="text-neutral-900 dark:text-zinc-100 font-semibold tabular-nums">
                    {seg.count}{" "}
                    <span className="text-neutral-400 dark:text-zinc-500 font-normal">
                      ({seg.pct}%)
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Tag Breakdown */}
      <section
        className="rounded-xl border border-neutral-200/90 dark:border-zinc-800 bg-white dark:bg-[#141417] p-5 space-y-3 shadow-2xs"
        aria-labelledby="tag-dist-heading"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <TagIcon className="h-4 w-4 text-orange-500" />
            <h3
              id="tag-dist-heading"
              className="text-sm font-semibold text-neutral-900 dark:text-zinc-100"
            >
              Tag Breakdown
            </h3>
          </div>
          <p className="text-[11px] text-neutral-500 dark:text-zinc-400">
            Tasks with multiple tags count toward each applicable tag.
          </p>
        </div>

        {tagDistribution.length === 0 ? (
          <div className="py-6 text-center text-xs text-neutral-500 dark:text-zinc-400">
            No tagged tasks in this scope.
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2.5">
            {tagDistribution.map((tag) => {
              const barPct = Math.round((tag.count / maxTagCount) * 100);
              const dotClass = TAG_DOT_COLORS[tag.color] ?? "bg-neutral-500";
              return (
                <li key={tag.tagId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="inline-flex items-center gap-1.5 text-neutral-700 dark:text-zinc-300 font-medium truncate">
                      <span
                        className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{tag.name}</span>
                    </span>
                    <span className="text-neutral-600 dark:text-zinc-300 font-semibold tabular-nums shrink-0">
                      {tag.count}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${dotClass} opacity-85`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
