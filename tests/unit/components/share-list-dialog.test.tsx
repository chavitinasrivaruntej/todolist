import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ShareListDialog } from "@/components/sharing/share-list-dialog";

const mockInvite = vi.fn();
const mockUpdateRole = vi.fn();
const mockRemoveMember = vi.fn();
const mockRevokeInvitation = vi.fn();
const mockInvalidate = vi.fn();

let currentRole: "OWNER" | "EDITOR" | "VIEWER" = "OWNER";

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    useUtils: () => ({
      sharing: {
        getMembersAndInvites: { invalidate: mockInvalidate },
      },
    }),
    sharing: {
      getMembersAndInvites: {
        useQuery: () => ({
          data: {
            currentUserRole: currentRole,
            owner: { id: "user-owner", email: "sri@caize.app" },
            members: [
              {
                id: "mem-1",
                listId: "list-1",
                userId: "user-2",
                role: "EDITOR",
                email: "ananya@caize.app",
              },
              {
                id: "mem-2",
                listId: "list-1",
                userId: "user-3",
                role: "VIEWER",
                email: "rohan@caize.app",
              },
            ],
            invitations: [
              {
                id: "inv-1",
                email: "alex@caize.app",
                role: "EDITOR",
                expiresAt: "2099-01-01T00:00:00.000Z",
                status: "PENDING",
              },
            ],
          },
          isLoading: false,
          isError: false,
          error: null,
        }),
      },
      invite: {
        useMutation: () => ({ mutate: mockInvite, isPending: false }),
      },
      updateRole: {
        useMutation: () => ({ mutate: mockUpdateRole, isPending: false }),
      },
      removeMember: {
        useMutation: () => ({ mutate: mockRemoveMember, isPending: false }),
      },
      revokeInvitation: {
        useMutation: () => ({ mutate: mockRevokeInvitation, isPending: false }),
      },
    },
  },
}));

describe("ShareListDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentRole = "OWNER";
  });

  it("opens the dialog with list name, subtitle, tabs, and closes on close button", () => {
    render(<ShareListDialog listId="list-1" listName="Personal" />);

    fireEvent.click(screen.getByRole("button", { name: /Share/i }));

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/Share “Personal”/)).toBeInTheDocument();
    expect(
      screen.getByText("Manage access and collaborate with your team.")
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Invite$/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Members \(3\)/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Pending \(1\)/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("allows owner to select access role and submit an invitation", () => {
    render(<ShareListDialog listId="list-1" listName="Personal" />);
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));

    const emailInput = screen.getByPlaceholderText("Enter email address");
    fireEvent.change(emailInput, { target: { value: "new@caize.app" } });

    fireEvent.click(screen.getByRole("button", { name: "Access role" }));
    fireEvent.click(screen.getByRole("option", { name: /Viewer/i }));

    fireEvent.click(screen.getByRole("button", { name: /Send invitation/i }));
    expect(mockInvite).toHaveBeenCalledWith({
      listId: "list-1",
      email: "new@caize.app",
      role: "VIEWER",
    });
  });

  it("renders members tab and supports role updates and member removal for owner", () => {
    render(<ShareListDialog listId="list-1" listName="Personal" />);
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));
    fireEvent.click(screen.getByRole("button", { name: /Members \(3\)/i }));

    expect(screen.getByText("sri@caize.app")).toBeInTheDocument();
    expect(screen.getByText("ananya@caize.app")).toBeInTheDocument();
    expect(screen.getByText("rohan@caize.app")).toBeInTheDocument();

    const roleSelect = screen.getByLabelText("Role for ananya@caize.app");
    fireEvent.change(roleSelect, { target: { value: "VIEWER" } });
    expect(mockUpdateRole).toHaveBeenCalledWith({
      memberId: "mem-1",
      role: "VIEWER",
    });

    fireEvent.click(screen.getByLabelText("Remove rohan@caize.app"));
    expect(mockRemoveMember).toHaveBeenCalledWith({ memberId: "mem-2" });
  });

  it("renders pending invitations tab and supports revoking an invite", () => {
    render(<ShareListDialog listId="list-1" listName="Personal" />);
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));
    fireEvent.click(screen.getByRole("button", { name: /Pending \(1\)/i }));

    expect(screen.getByText("alex@caize.app")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Revoke/i }));
    expect(mockRevokeInvitation).toHaveBeenCalledWith({
      invitationId: "inv-1",
    });
  });

  it("hides pending tab, invite form, and member management controls for non-owners", () => {
    currentRole = "EDITOR";
    render(<ShareListDialog listId="list-1" listName="Personal" />);
    fireEvent.click(screen.getByRole("button", { name: /Share/i }));

    expect(
      screen.queryByRole("button", { name: /Pending \(1\)/i })
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "Only the list owner has permission to invite new collaborators."
      )
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Members \(3\)/i }));
    expect(
      screen.queryByLabelText("Role for ananya@caize.app")
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Remove rohan@caize.app")
    ).not.toBeInTheDocument();
  });
});
