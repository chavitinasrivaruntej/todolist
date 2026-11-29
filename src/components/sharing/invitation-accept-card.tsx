"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/client";
import { createClient } from "@/lib/supabase/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Loader2,
  Users,
  CheckCircle,
  AlertTriangle,
  LogIn,
  UserPlus,
  LogOut,
  Check,
  ListTodo,
  Calendar,
  Pencil,
  Eye,
  Clock,
} from "lucide-react";

export interface InspectedInvitation {
  listId: string;
  listName: string;
  inviterEmail: string;
  role: "EDITOR" | "VIEWER";
  targetEmail: string;
  expiresAt: Date | string;
}

interface InvitationAcceptCardProps {
  token: string;
  initialInvite?: InspectedInvitation | null;
  initialInspectError?: string | null;
  initialSessionEmail?: string | null;
}

function getInitials(label: string): string {
  const local = label.split("@")[0] ?? label;
  const parts = local.split(/[._\-\s]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (local.slice(0, 2) || "U").toUpperCase();
}

function BrandHeader() {
  return (
    <div className="flex items-center justify-center gap-2.5">
      <div className="h-8 w-8 rounded-lg bg-orange-500 text-white flex items-center justify-center shadow-xs">
        <Check className="h-5 w-5 stroke-[2.5]" />
      </div>
      <span className="text-lg font-bold tracking-tight text-neutral-900 dark:text-zinc-100">
        Caize Todo
      </span>
    </div>
  );
}

export function InvitationAcceptCard({
  token,
  initialInvite,
  initialInspectError,
  initialSessionEmail,
}: InvitationAcceptCardProps) {
  const router = useRouter();
  const hasServerSession = initialSessionEmail !== undefined;
  const [sessionEmail, setSessionEmail] = React.useState<string | null>(
    initialSessionEmail ?? null
  );
  const [isCheckingSession, setIsCheckingSession] = React.useState(
    !hasServerSession
  );
  const [actionError, setActionError] = React.useState<string | null>(null);

  // Check current client session only if not already resolved server-side
  React.useEffect(() => {
    if (hasServerSession) return;
    async function checkAuth() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        setSessionEmail(user?.email ?? null);
      } catch {
        setSessionEmail(null);
      } finally {
        setIsCheckingSession(false);
      }
    }
    checkAuth();
  }, [hasServerSession]);

  const hasInitialResult =
    Boolean(initialInvite) || Boolean(initialInspectError);

  // Query invitation metadata safely (skipped when SSR already resolved it)
  const {
    data: queriedInvite,
    isLoading: isInspectLoading,
    error: queryInspectError,
  } = trpc.invitation.inspect.useQuery(
    { token },
    {
      enabled: !hasInitialResult,
      retry: false,
    }
  );

  const invite = initialInvite ?? queriedInvite;
  const inspectErrorMessage =
    initialInspectError ?? queryInspectError?.message ?? null;

  const acceptMutation = trpc.invitation.accept.useMutation({
    onSuccess: (data) => {
      router.push(`/?listId=${data.listId}`);
      router.refresh();
    },
    onError: (err) => {
      setActionError(err.message);
    },
  });

  const handleSignOutAndSwitch = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(`/login?redirect=${encodeURIComponent(`/invite/${token}`)}`);
  };

  const handleAccept = () => {
    if (acceptMutation.isPending) return;
    setActionError(null);
    acceptMutation.mutate({ token });
  };

  if ((isInspectLoading && !hasInitialResult) || isCheckingSession) {
    return (
      <div className="w-full rounded-2xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 shadow-lg p-8 sm:p-12">
        <BrandHeader />
        <div className="flex flex-col items-center justify-center py-10 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
          <p className="text-sm text-neutral-500 dark:text-zinc-400">
            Verifying invitation link...
          </p>
        </div>
      </div>
    );
  }

  if (inspectErrorMessage || !invite) {
    const errorText =
      inspectErrorMessage ??
      "This invitation link is not valid or has already expired.";
    const lowerError = errorText.toLowerCase();
    const isAlreadyAccepted = lowerError.includes("already been accepted");
    const isExpired =
      lowerError.includes("expired") && !lowerError.includes("invalid");

    return (
      <div className="w-full rounded-2xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 shadow-lg p-6 sm:p-10 text-center">
        <BrandHeader />

        <div
          className={cn(
            "mx-auto mt-6 h-12 w-12 rounded-xl flex items-center justify-center",
            isAlreadyAccepted
              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
              : isExpired
                ? "bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
                : "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
          )}
        >
          {isAlreadyAccepted ? (
            <CheckCircle className="h-6 w-6" />
          ) : isExpired ? (
            <Clock className="h-6 w-6" />
          ) : (
            <AlertTriangle className="h-6 w-6" />
          )}
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-zinc-100 mt-4">
          {isAlreadyAccepted
            ? "Invitation already accepted"
            : isExpired
              ? "Invitation expired"
              : "Invalid invitation"}
        </h1>
        <p className="text-sm text-neutral-500 dark:text-zinc-400 mt-2 max-w-md mx-auto">
          {errorText}
        </p>

        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "default" }),
              "h-10 px-6 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm"
            )}
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isEmailMatching =
    sessionEmail &&
    sessionEmail.toLowerCase() === invite.targetEmail.toLowerCase();

  const formattedExpiry = invite.expiresAt
    ? new Date(invite.expiresAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="w-full rounded-2xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 shadow-lg p-6 sm:p-10">
      <BrandHeader />

      {/* Invitation Heading */}
      <div className="text-center mt-6">
        <div className="mx-auto h-12 w-12 rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400 flex items-center justify-center">
          <Users className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-zinc-100 mt-4">
          You&apos;re invited!
        </h1>
        <p className="text-sm text-neutral-500 dark:text-zinc-400 mt-1">
          You&apos;ve been invited to collaborate on a shared list.
        </p>
      </div>

      {/* Invitation Details Panel */}
      <div className="mt-6 rounded-xl border border-neutral-200/80 dark:border-zinc-800 bg-neutral-50/70 dark:bg-[#0A0A0C] divide-y divide-neutral-200/80 dark:divide-zinc-800">
        {/* Inviter Info */}
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-zinc-500 mb-2.5">
            Invited by
          </p>
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-full bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300 font-semibold text-xs flex items-center justify-center shrink-0">
              {getInitials(invite.inviterEmail)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                {invite.inviterEmail}
              </p>
              <p className="text-xs text-neutral-500 dark:text-zinc-400">
                List collaborator invitation
              </p>
            </div>
          </div>
        </div>

        {/* Shared List Info */}
        <div className="p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-zinc-500 mb-2.5">
            Shared list
          </p>
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400 flex items-center justify-center shrink-0">
              <ListTodo className="h-4 w-4" />
            </div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 truncate">
              {invite.listName}
            </p>
          </div>
        </div>

        {/* Access & Expiration */}
        <div className="p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-neutral-500 dark:text-zinc-400">
              Your access
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                invite.role === "EDITOR"
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                  : "bg-neutral-100 text-neutral-700 dark:bg-zinc-800 dark:text-zinc-300"
              )}
            >
              {invite.role === "EDITOR" ? (
                <Pencil className="h-3 w-3" />
              ) : (
                <Eye className="h-3 w-3" />
              )}
              {invite.role === "EDITOR" ? "Editor" : "Viewer"}
            </span>
          </div>

          {formattedExpiry && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500 dark:text-zinc-400">
                Invitation expires
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800 dark:text-zinc-200">
                <Calendar className="h-3.5 w-3.5 text-neutral-400 dark:text-zinc-500" />
                {formattedExpiry}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-neutral-500 dark:text-zinc-400">
              Invited email
            </span>
            <span className="font-mono font-medium text-neutral-800 dark:text-zinc-200 truncate">
              {invite.targetEmail}
            </span>
          </div>
        </div>
      </div>

      {/* Action Error */}
      {actionError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* State B — Unauthenticated */}
      {!sessionEmail && (
        <div className="mt-6 space-y-3">
          <p className="text-xs text-neutral-600 dark:text-zinc-400 text-center">
            Please sign in or create an account with{" "}
            <strong className="text-neutral-900 dark:text-zinc-100">
              {invite.targetEmail}
            </strong>{" "}
            to accept this invitation.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Link
              href={`/login?redirect=${encodeURIComponent(`/invite/${token}`)}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 rounded-xl w-full text-xs font-semibold border-neutral-200 dark:border-zinc-800"
              )}
            >
              <LogIn className="mr-2 h-4 w-4" />
              Sign in
            </Link>
            <Link
              href={`/register?redirect=${encodeURIComponent(`/invite/${token}`)}`}
              className={cn(
                buttonVariants({ variant: "default" }),
                "h-10 rounded-xl w-full text-xs font-semibold bg-orange-500 hover:bg-orange-600 text-white"
              )}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Create account
            </Link>
          </div>
        </div>
      )}

      {/* State A — Authenticated with matching email */}
      {sessionEmail && isEmailMatching && (
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>Signed in as {sessionEmail}</span>
          </div>

          <Button
            className="w-full h-11 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm shadow-xs transition-colors"
            onClick={handleAccept}
            disabled={acceptMutation.isPending}
          >
            {acceptMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Accepting invitation...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Accept invitation
              </>
            )}
          </Button>

          <p className="text-center text-xs text-neutral-500 dark:text-zinc-400">
            By accepting, you&apos;ll gain access according to your assigned role.
          </p>
        </div>
      )}

      {/* State C — Authenticated with mismatched email */}
      {sessionEmail && !isEmailMatching && (
        <div className="mt-6 space-y-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Account mismatch</p>
              <p className="mt-0.5">
                You are signed in as <strong>{sessionEmail}</strong>, but this
                invitation was sent to <strong>{invite.targetEmail}</strong>.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="w-full h-10 rounded-xl text-xs font-semibold border-neutral-200 dark:border-zinc-800"
            onClick={handleSignOutAndSwitch}
          >
            <LogOut className="mr-2 h-3.5 w-3.5" />
            Sign out &amp; switch account
          </Button>
        </div>
      )}

      <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-zinc-800/80 text-center">
        <Link
          href="/"
          className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
