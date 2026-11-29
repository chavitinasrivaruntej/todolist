"use client";

import React, { useState } from "react";
import type { WeeklyVelocityPoint } from "@/lib/validations/analytics";
import { Button } from "@/components/ui/button";
import { Table, BarChart3 } from "lucide-react";

interface VelocityChartProps {
  weeks: WeeklyVelocityPoint[];
  timezone: "UTC";
}

export function VelocityChart({ weeks, timezone }: VelocityChartProps) {
  const [showTable, setShowTable] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (weeks.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-neutral-500 dark:text-zinc-400">
        No calendar weeks available for the selected range.
      </div>
    );
  }

  const maxCount = Math.max(
    1,
    ...weeks.map((w) => Math.max(w.createdCount, w.completedCount))
  );

  const chartHeight = 210;
  const chartWidth = Math.max(520, weeks.length * 44);
  const paddingLeft = 34;
  const paddingRight = 14;
  const paddingTop = 14;
  const paddingBottom = 34;
  const plotHeight = chartHeight - paddingTop - paddingBottom;
  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const groupWidth = plotWidth / weeks.length;
  const barWidth = Math.min(18, Math.max(6, Math.floor((groupWidth - 8) / 2)));

  const labelStep = Math.max(1, Math.ceil(weeks.length / 8));

  const yTicks = [0, Math.ceil(maxCount / 2), maxCount].filter(
    (v, idx, arr) => arr.indexOf(v) === idx
  );

  const activePoint = hoveredIdx !== null ? weeks[hoveredIdx] : null;

  return (
    <div className="space-y-3">
      {/* Legend & Table Toggle */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-4 text-xs text-neutral-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="h-2.5 w-2.5 rounded-xs bg-orange-500 dark:bg-orange-400"
              aria-hidden="true"
            />
            Created
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className="h-2.5 w-2.5 rounded-xs bg-emerald-500 dark:bg-emerald-400"
              aria-hidden="true"
            />
            Completed
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activePoint && (
            <span
              className="text-[11px] text-neutral-700 dark:text-zinc-200 bg-orange-50 dark:bg-orange-500/15 border border-orange-200/70 dark:border-orange-500/20 px-2 py-0.5 rounded-md"
              aria-live="polite"
            >
              Week of {activePoint.weekStart} ({timezone}):{" "}
              <strong>{activePoint.createdCount}</strong> created,{" "}
              <strong>{activePoint.completedCount}</strong> completed
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowTable((prev) => !prev)}
            className="h-7 px-2 text-xs gap-1 text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            aria-expanded={showTable}
          >
            {showTable ? (
              <>
                <BarChart3 className="h-3.5 w-3.5" />
                Chart view
              </>
            ) : (
              <>
                <Table className="h-3.5 w-3.5" />
                Table view
              </>
            )}
          </Button>
        </div>
      </div>

      {!showTable ? (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full h-56 min-w-[440px]"
            role="img"
            aria-label={`Weekly created versus completed tasks bar chart across ${weeks.length} calendar weeks in ${timezone}`}
          >
            {/* Horizontal grid lines */}
            {yTicks.map((tick) => {
              const y =
                paddingTop + plotHeight - (tick / maxCount) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={chartWidth - paddingRight}
                    y2={y}
                    className="stroke-neutral-200/80 dark:stroke-zinc-800"
                    strokeDasharray={tick === 0 ? undefined : "3 3"}
                  />
                  <text
                    x={paddingLeft - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-neutral-400 dark:fill-zinc-500 text-[10px]"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Week bar groups */}
            {weeks.map((week, idx) => {
              const centerX = paddingLeft + idx * groupWidth + groupWidth / 2;
              const createdHeight = (week.createdCount / maxCount) * plotHeight;
              const completedHeight = (week.completedCount / maxCount) * plotHeight;
              const createdY = paddingTop + plotHeight - createdHeight;
              const completedY = paddingTop + plotHeight - completedHeight;

              return (
                <g
                  key={week.weekStart}
                  tabIndex={0}
                  role="group"
                  aria-label={`Week of ${week.weekStart}: ${week.createdCount} created, ${week.completedCount} completed`}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onFocus={() => setHoveredIdx(idx)}
                  onBlur={() => setHoveredIdx(null)}
                  className="outline-none cursor-pointer"
                >
                  <rect
                    x={paddingLeft + idx * groupWidth}
                    y={paddingTop}
                    width={groupWidth}
                    height={plotHeight}
                    fill="transparent"
                  />
                  {/* Created bar (Orange) */}
                  <rect
                    x={centerX - barWidth - 1.5}
                    y={createdY}
                    width={barWidth}
                    height={Math.max(createdHeight, week.createdCount > 0 ? 3 : 0)}
                    rx={3}
                    className="fill-orange-500 dark:fill-orange-400 transition-opacity hover:opacity-85"
                  />
                  {/* Completed bar (Emerald Green) */}
                  <rect
                    x={centerX + 1.5}
                    y={completedY}
                    width={barWidth}
                    height={Math.max(completedHeight, week.completedCount > 0 ? 3 : 0)}
                    rx={3}
                    className="fill-emerald-500 dark:fill-emerald-400 transition-opacity hover:opacity-85"
                  />

                  {idx % labelStep === 0 && (
                    <text
                      x={centerX}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      className="fill-neutral-500 dark:fill-zinc-400 text-[10px]"
                    >
                      {week.weekLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="max-h-60 overflow-y-auto rounded-xl border border-neutral-200 dark:border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 dark:bg-zinc-900/70 text-neutral-500 dark:text-zinc-400 border-b border-neutral-200 dark:border-zinc-800">
              <tr>
                <th className="px-3 py-2 font-medium">Week Starting (Mon, {timezone})</th>
                <th className="px-3 py-2 font-medium text-right">Created</th>
                <th className="px-3 py-2 font-medium text-right">Completed</th>
                <th className="px-3 py-2 font-medium text-right">Net Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-zinc-800">
              {weeks.map((week) => (
                <tr key={week.weekStart} className="hover:bg-neutral-50 dark:hover:bg-zinc-900/40">
                  <td className="px-3 py-1.5 font-mono text-[11px] text-neutral-700 dark:text-zinc-300">
                    {week.weekStart}
                  </td>
                  <td className="px-3 py-1.5 text-right text-orange-600 dark:text-orange-400 font-medium tabular-nums">
                    {week.createdCount}
                  </td>
                  <td className="px-3 py-1.5 text-right text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                    {week.completedCount}
                  </td>
                  <td className="px-3 py-1.5 text-right text-neutral-600 dark:text-zinc-400 tabular-nums">
                    {week.netActivity > 0 ? `+${week.netActivity}` : week.netActivity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
