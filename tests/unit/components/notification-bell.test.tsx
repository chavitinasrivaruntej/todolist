import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { trpc } from "@/lib/trpc/client";

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    useUtils: vi.fn(),
    notification: {
      getUnreadCount: {
        useQuery: vi.fn(),
      },
      list: {
        useQuery: vi.fn(),
      },
      markAsRead: {
        useMutation: vi.fn(),
      },
      markAllAsRead: {
        useMutation: vi.fn(),
      },
      delete: {
        useMutation: vi.fn(),
      },
    },
  },
}));

describe("NotificationBell Component", () => {
  const mockInvalidate = vi.fn();
  const mockMarkAll = vi.fn();
  const mockMarkOne = vi.fn();
  const mockDelete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(trpc.useUtils).mockReturnValue({
      notification: {
        getUnreadCount: { invalidate: mockInvalidate },
        list: { invalidate: mockInvalidate },
      },
    } as any);

    vi.mocked(trpc.notification.markAllAsRead.useMutation).mockReturnValue({
      mutate: mockMarkAll,
      isPending: false,
    } as any);

    vi.mocked(trpc.notification.markAsRead.useMutation).mockReturnValue({
      mutate: mockMarkOne,
      isPending: false,
    } as any);

    vi.mocked(trpc.notification.delete.useMutation).mockReturnValue({
      mutate: mockDelete,
      isPending: false,
    } as any);
  });

  it("should render bell with unread badge when count > 0", () => {
    vi.mocked(trpc.notification.getUnreadCount.useQuery).mockReturnValue({
      data: { count: 3 },
    } as any);
    vi.mocked(trpc.notification.list.useQuery).mockReturnValue({
      data: { items: [], nextCursor: null },
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetch: vi.fn(),
    } as any);

    render(<NotificationBell />);

    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("should open notification panel on click, show unread indicator, and close on Escape", async () => {
    vi.mocked(trpc.notification.getUnreadCount.useQuery).mockReturnValue({
      data: { count: 1 },
    } as any);

    const mockNotifications = [
      {
        id: "notif-1",
        userId: "u-1",
        actorId: "u-2",
        listId: "list-1",
        type: "INVITATION_RECEIVED",
        title: "New List Invitation",
        message: "Alice invited you to collaborate on 'Design System' as EDITOR.",
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ];

    vi.mocked(trpc.notification.list.useQuery).mockReturnValue({
      data: { items: mockNotifications, nextCursor: null },
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetch: vi.fn(),
    } as any);

    render(<NotificationBell />);

    fireEvent.click(screen.getByRole("button", { name: /Notifications/i }));

    await waitFor(() => {
      expect(screen.getByRole("dialog", { name: "Notifications" })).toBeInTheDocument();
      expect(screen.getByText("New List Invitation")).toBeInTheDocument();
      expect(screen.getByText("New")).toBeInTheDocument();
      expect(screen.getByLabelText("Unread")).toBeInTheDocument();
      expect(
        screen.getByText("Alice invited you to collaborate on 'Design System' as EDITOR.")
      ).toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Notifications" })).not.toBeInTheDocument();
  });

  it("should support mark as read, mark all as read, delete, and list navigation", async () => {
    const onSelectList = vi.fn();
    vi.mocked(trpc.notification.getUnreadCount.useQuery).mockReturnValue({
      data: { count: 1 },
    } as any);

    const mockNotifications = [
      {
        id: "notif-1",
        userId: "u-1",
        actorId: "u-2",
        listId: "list-1",
        type: "INVITATION_ACCEPTED",
        title: "Invitation accepted",
        message: "Ananya joined Team Tasks.",
        isRead: false,
        createdAt: new Date().toISOString(),
      },
    ];

    vi.mocked(trpc.notification.list.useQuery).mockReturnValue({
      data: { items: mockNotifications, nextCursor: "cursor-2" },
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetch: vi.fn(),
    } as any);

    render(<NotificationBell onSelectList={onSelectList} />);
    fireEvent.click(screen.getByRole("button", { name: /Notifications/i }));

    expect(screen.getByText("View more notifications")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    expect(mockMarkAll).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Mark as read" }));
    expect(mockMarkOne).toHaveBeenCalledWith({ id: "notif-1" });

    fireEvent.click(screen.getByRole("button", { name: "Delete notification" }));
    expect(mockDelete).toHaveBeenCalledWith({ id: "notif-1" });

    fireEvent.click(screen.getByText("Invitation accepted"));
    expect(onSelectList).toHaveBeenCalledWith("list-1");
    expect(screen.queryByRole("dialog", { name: "Notifications" })).not.toBeInTheDocument();
  });

  it("should show loading, empty, and error states", () => {
    vi.mocked(trpc.notification.getUnreadCount.useQuery).mockReturnValue({
      data: { count: 0 },
    } as any);

    // Loading state
    vi.mocked(trpc.notification.list.useQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
      isRefetching: false,
      refetch: vi.fn(),
    } as any);

    const { rerender } = render(<NotificationBell />);
    fireEvent.click(screen.getByRole("button", { name: /Notifications/i }));
    expect(screen.getByText("Loading notifications...")).toBeInTheDocument();

    // Error state
    const mockRefetch = vi.fn();
    vi.mocked(trpc.notification.list.useQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: { message: "Network failed" },
      isRefetching: false,
      refetch: mockRefetch,
    } as any);
    rerender(<NotificationBell />);
    expect(screen.getByText("Could not load notifications")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(mockRefetch).toHaveBeenCalledTimes(1);

    // Empty state
    vi.mocked(trpc.notification.list.useQuery).mockReturnValue({
      data: { items: [], nextCursor: null },
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetch: vi.fn(),
    } as any);
    rerender(<NotificationBell />);
    expect(screen.getByText("You're all caught up!")).toBeInTheDocument();
  });
});
