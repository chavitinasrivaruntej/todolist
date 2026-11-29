"use client";

import * as React from "react";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Loader2,
  RefreshCw,
  UserPlus,
  CheckCircle2,
  UserMinus,
  LogOut,
  Shield,
  XCircle,
  AlertCircle,
} from "lucide-react";
import type { NotificationType } from "@/db/schema/notifications";

interface NotificationBellProps {
  onSelectList?: (listId: string) => void;
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffInSeconds < 60) return "Just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minute" : "minutes"} ago`;
  }
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? "hour" : "hours"} ago`;
  }
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? "day" : "days"} ago`;
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function getNotificationVisual(type: NotificationType): {
  icon: React.ReactNode;
  badgeClass: string;
} {
  switch (type) {
    case "INVITATION_ACCEPTED":
      return {
        icon: <CheckCircle2 className="h-4 w-4" />,
        badgeClass:
          "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400",
      };
    case "INVITATION_RECEIVED":
      return {
        icon: <UserPlus className="h-4 w-4" />,
        badgeClass:
          "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
      };
    case "MEMBER_ROLE_CHANGED":
      return {
        icon: <Shield className="h-4 w-4" />,
        badgeClass:
          "bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400",
      };
    case "MEMBER_LEFT":
      return {
        icon: <LogOut className="h-4 w-4" />,
        badgeClass:
          "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400",
      };
    case "MEMBER_REMOVED":
      return {
        icon: <UserMinus className="h-4 w-4" />,
        badgeClass:
          "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400",
      };
    case "INVITATION_REVOKED":
      return {
        icon: <XCircle className="h-4 w-4" />,
        badgeClass:
          "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400",
      };
    default:
      return {
        icon: <Bell className="h-4 w-4" />,
        badgeClass:
          "bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400",
      };
  }
}

export function NotificationBell({ onSelectList }: NotificationBellProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [limit, setLimit] = React.useState(20);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);

  const utils = trpc.useUtils();

  const { data: unreadData } = trpc.notification.getUnreadCount.useQuery(undefined, {
    refetchOnWindowFocus: true,
  });

  const {
    data: notificationsData,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = trpc.notification.list.useQuery(
    { limit },
    {
      enabled: isOpen,
      refetchOnWindowFocus: true,
    }
  );

  const markAsReadMutation = trpc.notification.markAsRead.useMutation({
    onSuccess: () => {
      setActionError(null);
      utils.notification.getUnreadCount.invalidate();
      utils.notification.list.invalidate();
    },
    onError: (err) => {
      setActionError(err.message || "Failed to mark notification as read.");
    },
  });

  const markAllAsReadMutation = trpc.notification.markAllAsRead.useMutation({
    onSuccess: () => {
      setActionError(null);
      utils.notification.getUnreadCount.invalidate();
      utils.notification.list.invalidate();
    },
    onError: (err) => {
      setActionError(err.message || "Failed to mark all notifications as read.");
    },
  });

  const deleteMutation = trpc.notification.delete.useMutation({
    onSuccess: () => {
      setActionError(null);
      utils.notification.getUnreadCount.invalidate();
      utils.notification.list.invalidate();
    },
    onError: (err) => {
      setActionError(err.message || "Failed to delete notification.");
    },
  });

  const unreadCount = unreadData?.count ?? 0;

  // Close panel when clicking outside or pressing Escape
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleNotificationClick = (item: {
    listId: string | null;
    isRead: boolean;
    id: string;
  }) => {
    if (!item.isRead) {
      markAsReadMutation.mutate({ id: item.id });
    }
    if (item.listId && onSelectList) {
      onSelectList(item.listId);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell Button */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="relative h-9 w-9 rounded-lg text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/70"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title="Notifications"
      >
        <Bell className="h-[18px] w-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-orange-500 px-1 text-[10px] font-bold text-white shadow-xs ring-2 ring-white dark:ring-[#141417]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {/* Floating Popover */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-14 sm:inset-x-auto sm:absolute sm:right-0 sm:top-11 z-50 w-auto sm:w-[420px] max-h-[min(520px,calc(100vh-5rem))] rounded-2xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] shadow-xl flex flex-col overflow-hidden"
        >
          {/* Sticky Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-200/80 dark:border-zinc-800 shrink-0 bg-white dark:bg-[#141417]">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-neutral-900 dark:text-zinc-100 leading-none">
                Notifications
              </h3>
              {unreadCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-orange-50 dark:bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                  {unreadCount} new
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 dark:text-zinc-500 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                onClick={() => refetch()}
                disabled={isRefetching}
                title="Refresh notifications"
                aria-label="Refresh notifications"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRefetching ? "animate-spin" : ""}`}
                />
              </Button>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllAsReadMutation.mutate()}
                  disabled={markAllAsReadMutation.isPending}
                  className="text-xs font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300 px-2 py-1 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-colors disabled:opacity-50"
                >
                  Mark all as read
                </button>
              )}
            </div>
          </div>

          {/* Mutation Error Banner */}
          {actionError && (
            <div
              role="alert"
              className="mx-3 mt-3 flex items-center justify-between gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-3 py-2 text-xs text-red-700 dark:text-red-300 shrink-0"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-[11px] font-semibold hover:underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Scrollable List Content */}
          <div className="overflow-y-auto flex-1 divide-y divide-neutral-100 dark:divide-zinc-800/70">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-neutral-400 dark:text-zinc-500">
                <Loader2 className="h-6 w-6 animate-spin text-orange-500 mb-2.5" />
                <p className="text-xs">Loading notifications...</p>
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                <div className="h-10 w-10 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mb-2.5">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
                  Could not load notifications
                </p>
                <p className="text-[11px] text-neutral-500 dark:text-zinc-400 mt-0.5 mb-3">
                  {error?.message || "Please try again."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => refetch()}
                  className="h-8 text-xs rounded-lg"
                >
                  Retry
                </Button>
              </div>
            ) : notificationsData?.items && notificationsData.items.length > 0 ? (
              notificationsData.items.map((item) => {
                const { icon, badgeClass } = getNotificationVisual(item.type);
                return (
                  <div
                    key={item.id}
                    className={`group relative flex items-start gap-3 px-4 py-3.5 transition-colors ${
                      !item.isRead
                        ? "bg-orange-50/70 hover:bg-orange-50 dark:bg-orange-500/10 dark:hover:bg-orange-500/15"
                        : "bg-white hover:bg-neutral-50 dark:bg-[#141417] dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    {/* Unread indicator dot */}
                    <div className="w-2 shrink-0 flex justify-center pt-3.5">
                      {!item.isRead && (
                        <span
                          aria-label="Unread"
                          className="h-2 w-2 rounded-full bg-orange-500"
                        />
                      )}
                    </div>

                    {/* Semantic Icon */}
                    <div
                      className={`mt-0.5 h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${badgeClass}`}
                    >
                      {icon}
                    </div>

                    {/* Body */}
                    <div
                      className="flex-1 min-w-0 cursor-pointer"
                      onClick={() => handleNotificationClick(item)}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs leading-snug ${
                            !item.isRead
                              ? "font-semibold text-neutral-900 dark:text-zinc-100"
                              : "font-medium text-neutral-800 dark:text-zinc-200"
                          }`}
                        >
                          {item.title}
                        </p>

                        <div className="flex items-center gap-1 shrink-0">
                          {!item.isRead && (
                            <span className="rounded-md bg-orange-100 dark:bg-orange-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 dark:text-orange-300">
                              New
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-neutral-600 dark:text-zinc-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-1.5">
                        <span className="text-[11px] text-neutral-400 dark:text-zinc-500">
                          {formatRelativeTime(new Date(item.createdAt))}
                        </span>

                        {/* Hover / Focus Actions */}
                        <div className="flex items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity">
                          {!item.isRead && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 rounded-md text-neutral-400 hover:text-orange-600 hover:bg-orange-100/60 dark:hover:text-orange-400 dark:hover:bg-orange-500/20"
                              onClick={(e) => {
                                e.stopPropagation();
                                markAsReadMutation.mutate({ id: item.id });
                              }}
                              title="Mark as read"
                              aria-label="Mark as read"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 rounded-md text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/40"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteMutation.mutate({ id: item.id });
                            }}
                            title="Delete"
                            aria-label="Delete notification"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-orange-50 dark:bg-orange-500/15 text-orange-500 mb-3">
                  <CheckCheck className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-zinc-100">
                  You&apos;re all caught up!
                </p>
                <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-1">
                  No notifications to show.
                </p>
              </div>
            )}
          </div>

          {/* Footer: Load more when cursor exists */}
          {notificationsData?.nextCursor && limit < 50 && (
            <div className="border-t border-neutral-100 dark:border-zinc-800 px-4 py-2.5 text-center bg-white dark:bg-[#141417] shrink-0">
              <button
                type="button"
                onClick={() => setLimit((prev) => Math.min(prev + 20, 50))}
                className="text-xs font-semibold text-orange-600 hover:text-orange-700 dark:text-orange-400 dark:hover:text-orange-300 transition-colors"
              >
                View more notifications
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
