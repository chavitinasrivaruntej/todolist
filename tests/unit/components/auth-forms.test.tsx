import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";

const mockPush = vi.fn();
const mockRefresh = vi.fn();
let mockRedirectParam: string | null = null;

const mockSignInWithPassword = vi.fn();
const mockSignInWithOAuth = vi.fn();
const mockSignUp = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  useSearchParams: () => ({
    get: (key: string) => (key === "redirect" ? mockRedirectParam : null),
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      signInWithPassword: mockSignInWithPassword,
      signInWithOAuth: mockSignInWithOAuth,
      signUp: mockSignUp,
    },
  }),
}));

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRedirectParam = null;
  });

  it("renders branding, inputs, password toggle, OAuth button, and register link", () => {
    render(<LoginForm />);

    expect(screen.getByText("Caize Todo")).toBeInTheDocument();
    expect(screen.getByText("Welcome back")).toBeInTheDocument();
    expect(
      screen.getByText("Sign in to continue to Caize Todo.")
    ).toBeInTheDocument();

    const passwordInput = screen.getByLabelText("Password") as HTMLInputElement;
    expect(passwordInput.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput.type).toBe("text");

    expect(
      screen.getByRole("button", { name: "Sign in" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Continue with Google/i })
    ).toBeInTheDocument();

    const registerLink = screen.getByRole("link", { name: "Create account" });
    expect(registerLink).toHaveAttribute("href", "/register");
  });

  it("shows validation error on short password and signs in on valid credentials", async () => {
    mockSignInWithPassword.mockResolvedValueOnce({ error: null });
    mockRedirectParam = "/analytics";

    render(<LoginForm />);

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "sri@caize.app" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "short" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(
      await screen.findByText("Password must be at least 8 characters.")
    ).toBeInTheDocument();
    expect(mockSignInWithPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(mockSignInWithPassword).toHaveBeenCalledWith({
        email: "sri@caize.app",
        password: "password123",
      });
      expect(mockPush).toHaveBeenCalledWith("/analytics");
    });
  });

  it("initiates Google OAuth with sanitized callback URL", async () => {
    mockSignInWithOAuth.mockResolvedValueOnce({ error: null });
    render(<LoginForm />);

    fireEvent.click(
      screen.getByRole("button", { name: /Continue with Google/i })
    );

    await waitFor(() => {
      expect(mockSignInWithOAuth).toHaveBeenCalledWith({
        provider: "google",
        options: {
          redirectTo: expect.stringContaining("/api/auth/callback"),
        },
      });
    });
  });
});

describe("RegisterForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRedirectParam = null;
  });

  it("renders registration branding, supported fields, and sign-in link", () => {
    render(<RegisterForm />);

    expect(screen.getByText("Caize Todo")).toBeInTheDocument();
    expect(screen.getByText("Create your account")).toBeInTheDocument();
    expect(
      screen.getByText("Start organizing your work with Caize Todo.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Email address")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create account" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Continue with Google/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login"
    );
  });

  it("validates password mismatch and displays email confirmation notice when session is pending", async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: { id: "u-1" }, session: null },
      error: null,
    });

    render(<RegisterForm />);

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "new@caize.app" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "password123" },
    });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "different123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByText("Passwords do not match.")).toBeInTheDocument();
    expect(mockSignUp).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "password123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(mockSignUp).toHaveBeenCalledWith({
        email: "new@caize.app",
        password: "password123",
      });
      expect(
        screen.getByText(/Please check your email inbox to confirm your account/i)
      ).toBeInTheDocument();
    });
  });
});
