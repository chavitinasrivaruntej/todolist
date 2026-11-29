import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TaskDetailDrawer } from "@/components/todos/task-detail-drawer";
import type { TodoListItem } from "@/components/todos/todo-item";

const mockUpdateStatus = vi.fn();
const mockUpdateDetails = vi.fn();
const mockDelete = vi.fn();
const mockInvalidate = vi.fn();

vi.mock("@/components/todos/attachments/task-attachments-panel", () => ({
  TaskAttachmentsPanel: ({ isReadOnly }: { isReadOnly?: boolean }) => (
    <div data-testid="attachments-panel" data-readonly={String(Boolean(isReadOnly))}>
      Attachments Panel
    </div>
  ),
}));

vi.mock("@/components/tags/tag-selector", () => ({
  TagSelector: () => <div data-testid="tag-selector">Tag Selector</div>,
}));

vi.mock("@/lib/trpc/client", () => ({
  trpc: {
    useUtils: () => ({
      todo: { list: { invalidate: mockInvalidate } },
      todoList: { list: { invalidate: mockInvalidate } },
      activity: { listByList: { invalidate: mockInvalidate } },
      recurrence: { getById: { invalidate: mockInvalidate } },
    }),
    todo: {
      updateStatus: { useMutation: () => ({ mutate: mockUpdateStatus, isPending: false }) },
      updateDetails: { useMutation: () => ({ mutate: mockUpdateDetails, isPending: false }) },
      delete: { useMutation: () => ({ mutate: mockDelete, isPending: false }) },
    },
    recurrence: {
      getById: { useQuery: () => ({ data: null, isLoading: false }) },
      pause: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
      resume: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
      end: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
      detach: { useMutation: () => ({ mutate: vi.fn(), isPending: false }) },
    },
    activity: {
      listByList: {
        useQuery: () => ({
          data: {
            items: [
              {
                id: "act-1",
                entityId: "todo-1",
                action: "TODO_CREATED",
                metadata: {},
                createdAt: "2026-11-25T10:00:00Z",
              },
              {
                id: "act-other",
                entityId: "todo-other",
                action: "TODO_CREATED",
                metadata: {},
                createdAt: "2026-11-25T10:00:00Z",
              },
            ],
          },
          isLoading: false,
        }),
      },
    },
  },
}));

const sampleTodo: TodoListItem = {
  id: "todo-1",
  listId: "list-1",
  title: "Finish the analytics dashboard",
  description: "Complete velocity and distributions.",
  status: "IN_PROGRESS",
  priority: "HIGH",
  dueDate: "2026-11-30",
  recurrenceRuleId: null,
  occurrenceNumber: null,
  version: 1,
  createdAt: "2026-11-25T10:00:00Z",
  updatedAt: "2026-11-25T10:00:00Z",
  tags: [{ id: "tag-1", name: "Analytics", color: "indigo", listId: "list-1", createdAt: "2026-11-25T10:00:00Z", updatedAt: "2026-11-25T10:00:00Z" }],
  attachmentCount: 2,
};

describe("TaskDetailDrawer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders properties, description, attachments, recurrence state, and task-scoped activity", () => {
    render(
      <TaskDetailDrawer
        todo={sampleTodo}
        listId="list-1"
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText("Finish the analytics dashboard")).toBeInTheDocument();
    expect(screen.getByText("Complete velocity and distributions.")).toBeInTheDocument();
    expect(screen.getByText("Analytics")).toBeInTheDocument();
    expect(screen.getByTestId("attachments-panel")).toBeInTheDocument();
    expect(screen.getByText("Not recurring")).toBeInTheDocument();
    expect(screen.getByText("Task created")).toBeInTheDocument();
  });

  it("allows status toggle, description editing, and closing", () => {
    const onClose = vi.fn();
    render(
      <TaskDetailDrawer
        todo={sampleTodo}
        listId="list-1"
        isOpen={true}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByRole("checkbox", { name: /Mark task as done/i }));
    expect(mockUpdateStatus).toHaveBeenCalledWith({ id: "todo-1", status: "DONE" });

    fireEvent.click(screen.getByRole("button", { name: /^Edit$/i }));
    const textarea = screen.getByPlaceholderText("Add task details...");
    fireEvent.change(textarea, { target: { value: "Updated details" } });
    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    expect(mockUpdateDetails).toHaveBeenCalledWith({
      id: "todo-1",
      description: "Updated details",
    });

    fireEvent.click(screen.getByRole("button", { name: /Close task details/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("enforces read-only behavior for Viewers", () => {
    render(
      <TaskDetailDrawer
        todo={sampleTodo}
        listId="list-1"
        isReadOnly={true}
        isOpen={true}
        onClose={vi.fn()}
      />
    );

    expect(screen.queryByRole("button", { name: /^Edit$/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Task actions menu/i })).not.toBeInTheDocument();
    expect(screen.getByTestId("attachments-panel")).toHaveAttribute("data-readonly", "true");
    expect(screen.getByLabelText("Task status")).toBeDisabled();
  });
});
