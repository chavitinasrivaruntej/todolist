"use client";

import React from "react";
import { type ViewMode } from "@/hooks/use-list-view-preference";
import { List, Columns3, History } from "lucide-react";

interface ViewSwitcherProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

export function ViewSwitcher({ currentView, onViewChange }: ViewSwitcherProps) {
  const tabs: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
    { id: "list", label: "List", icon: <List className="h-3.5 w-3.5" /> },
    { id: "board", label: "Kanban", icon: <Columns3 className="h-3.5 w-3.5" /> },
    { id: "activity", label: "Activity", icon: <History className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      role="group"
      aria-label="Task view mode switcher"
      className="flex items-center gap-5 border-b border-neutral-200 dark:border-zinc-800"
    >
      {tabs.map((tab) => {
        const isActive = currentView === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="button"
            aria-pressed={isActive}
            onClick={() => onViewChange(tab.id)}
            className={`relative flex items-center gap-1.5 pb-2.5 pt-1 text-xs font-medium transition-colors border-b-2 -mb-px ${
              isActive
                ? "border-orange-500 text-orange-600 dark:border-orange-400 dark:text-orange-400"
                : "border-transparent text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            <span className={isActive ? "text-orange-500 dark:text-orange-400" : ""}>
              {tab.icon}
            </span>
            <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
