import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { InvitationAcceptCard } from "@/components/sharing/invitation-accept-card";
import { trpc } from "@/lib/trpc/client";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockAcceptMutate = vi.fn();
const mockSignOut = vi.fn();
let mockUserEmail: string | null = null;

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: async () => ({
        data: { user: mockUserEmail ? { email: mockUserEmail } : null },
      }),
      signOut: mockSignOut,
    },
  }),
}));

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    invitation: {
      inspect: {
        useQuery: vi.fn(),
      },
      accept: {
        useMutation: vi.fn(),
      },
    },
  },
}));

describe("InvitationAcceptCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUserEmail = null;
    vi.mocked(trpc.invitation.accept.useMutation).mockReturnValue({
      mutate: mockAcceptMutate,
      isPending: false,
    } as any);
  });

  it("State A: renders invitation details and accepts for matching signed-in email", async () => {
    mockUserEmail = "invitee@caize.app";
    vi.mocked(trpc.invitation.inspect.useQuery).mockReturnValue({
      data: {
        listId: "list-1",
        listName: "Product Launch",
        inviterEmail: "alex.morgan@caize.app",
        role: "EDITOR",
        targetEmail: "invitee@caize.app",
        expiresAt: new Date("2099-04-05T00:00:00.000Z"),
      },
      isLoading: false,
      error: null,
    } as any);

    render(<InvitationAcceptCard token="tok-123" />);

    await waitFor(() => {
      expect(screen.getByText("You're invited!")).toBeInTheDocument();
    });

    expect(screen.getByText("alex.morgan@caize.app")).toBeInTheDocument();
    expect(screen.getByText("Product Launch")).toBeInTheDocument();
    expect(screen.getByText("Editor")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Accept invitation/i }));
    expect(mockAcceptMutate).toHaveBeenCalledWith({ token: "tok-123" });
  });

  it("State B: renders Sign in and Create account links with redirect when signed out", async () => {
    mockUserEmail = null;
    vi.mocked(trpc.invitation.inspect.useQuery).mockReturnValue({
      data: {
        listId: "list-1",
        listName: "Design Review",
        inviterEmail: "owner@caize.app",
        role: "VIEWER",
        targetEmail: "guest@caize.app",
        expiresAt: new Date("2099-04-05T00:00:00.000Z"),
      },
      isLoading: false,
      error: null,
    } as any);

    render(<InvitationAcceptCard token="tok-abc" />);

    await waitFor(() => {
      expect(screen.getByText("Viewer")).toBeInTheDocument();
    });

    expect(screen.getByRole("link", { name: /Sign in/i })).toHaveAttribute(
      "href",
      "/login?redirect=%2Finvite%2Ftok-abc"
    );
    expect(screen.getByRole("link", { name: /Create account/i })).toHaveAttribute(
      "href",
      "/register?redirect=%2Finvite%2Ftok-abc"
    );
  });

  it("State C: shows account mismatch and sign-out switch action for wrong email", async () => {
    mockUserEmail = "other@caize.app";
    mockSignOut.mockResolvedValueOnce({});
    vi.mocked(trpc.invitation.inspect.useQuery).mockReturnValue({
      data: {
        listId: "list-1",
        listName: "Product Launch",
        inviterEmail: "alex@caize.app",
        role: "EDITOR",
        targetEmail: "invitee@caize.app",
        expiresAt: new Date("2099-04-05T00:00:00.000Z"),
      },
      isLoading: false,
      error: null,
    } as any);

    render(<InvitationAcceptCard token="tok-mismatch" />);

    await waitFor(() => {
      expect(screen.getByText("Account mismatch")).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /Accept invitation/i })
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: /Sign out & switch account/i })
    );
    await waitFor(() => {
      expect(mockSignOut).toHaveBeenCalledTimes(1);
      expect(mockPush).toHaveBeenCalledWith(
        "/login?redirect=%2Finvite%2Ftok-mismatch"
      );
    });
  });

  it("States D, E, F: renders distinct expired, invalid, and already-accepted states", async () => {
    // Expired
    vi.mocked(trpc.invitation.inspect.useQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: {
        message: "This invitation has expired. Please ask the owner for a new invite.",
      },
    } as any);
    const { rerender } = render(<InvitationAcceptCard token="tok-exp" />);
    await waitFor(() => {
      expect(screen.getByText("Invitation expired")).toBeInTheDocument();
    });

    // Invalid
    vi.mocked(trpc.invitation.inspect.useQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: { message: "This invitation link is invalid or has expired." },
    } as any);
    rerender(<InvitationAcceptCard token="tok-bad" />);
    expect(screen.getByText("Invalid invitation")).toBeInTheDocument();

    // Already accepted
    vi.mocked(trpc.invitation.inspect.useQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: { message: "This invitation has already been accepted." },
    } as any);
    rerender(<InvitationAcceptCard token="tok-used" />);
    expect(screen.getByText("Invitation already accepted")).toBeInTheDocument();
  });
});
