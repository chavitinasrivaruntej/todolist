"use client";

import * as React from "react";
import { trpc } from "@/lib/trpc/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, XCircle, Clock, AlertCircle } from "lucide-react";

interface PendingInvitationsListProps {
  listId: string;
  invitations: Array<{
    id: string;
    email: string;
    role: "EDITOR" | "VIEWER";
    expiresAt: Date | string;
    status: string;
  }>;
}

export function PendingInvitationsList({
  listId,
  invitations,
}: PendingInvitationsListProps) {
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);

  const utils = trpc.useUtils();

  const revokeMutation = trpc.sharing.revokeInvitation.useMutation({
    onSuccess: async () => {
      setErrorMsg(null);
      setRevokingId(null);
      await utils.sharing.getMembersAndInvites.invalidate({ listId });
    },
    onError: (err) => {
      setRevokingId(null);
      setErrorMsg(err.message || "Failed to revoke invitation.");
    },
  });

  const handleRevoke = (invitationId: string) => {
    setErrorMsg(null);
    setRevokingId(invitationId);
    revokeMutation.mutate({ invitationId });
  };

  if (invitations.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-neutral-200 dark:border-zinc-800 py-8 text-center">
        <Clock className="h-5 w-5 text-neutral-400 dark:text-zinc-500 mx-auto mb-2" />
        <p className="text-xs text-neutral-500 dark:text-zinc-400">
          No pending invitations.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {invitations.map((inv) => {
        const isRevoking = revokingId === inv.id;
        const expiresDate = new Date(inv.expiresAt);
        const isExpired = new Date() > expiresDate;

        return (
          <div
            key={inv.id}
            className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] text-xs gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                  {inv.email}
                </span>
                <Badge
                  variant="secondary"
                  className={`text-[10px] py-0 px-2 font-semibold ${
                    inv.role === "EDITOR"
                      ? "bg-orange-50 text-orange-700 border border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30"
                      : "bg-neutral-100 text-neutral-700 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {inv.role === "EDITOR" ? "Editor" : "Viewer"}
                </Badge>
              </div>
              <div
                className={`flex items-center gap-1.5 text-[11px] ${
                  isExpired
                    ? "text-red-600 dark:text-red-400"
                    : "text-neutral-500 dark:text-zinc-400"
                }`}
              >
                <Clock className="h-3 w-3 shrink-0" />
                <span>
                  {isExpired
                    ? "Expired"
                    : `Expires ${expiresDate.toLocaleDateString()}`}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isRevoking}
              onClick={() => handleRevoke(inv.id)}
              className="h-8 rounded-lg text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 border-red-200 dark:border-red-900/60 shrink-0"
            >
              {isRevoking ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Revoking...
                </>
              ) : (
                <>
                  <XCircle className="h-3.5 w-3.5 mr-1.5" />
                  Revoke
                </>
              )}
            </Button>
          </div>
        );
      })}
    </div>
  );
}

