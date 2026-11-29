"use client";

import * as React from "react";
import { trpc } from "@/lib/trpc/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Trash2, Crown, Shield, Eye, AlertCircle } from "lucide-react";

interface MemberListProps {
  listId: string;
  owner: { id: string; email: string };
  members: Array<{
    id: string;
    listId: string;
    userId: string;
    role: "EDITOR" | "VIEWER";
    email?: string | null;
  }>;
  isOwner: boolean;
}

export function MemberList({
  listId,
  owner,
  members,
  isOwner,
}: MemberListProps) {
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [busyMemberId, setBusyMemberId] = React.useState<string | null>(null);

  const utils = trpc.useUtils();

  const updateRoleMutation = trpc.sharing.updateRole.useMutation({
    onSuccess: async () => {
      setErrorMsg(null);
      setBusyMemberId(null);
      await utils.sharing.getMembersAndInvites.invalidate({ listId });
    },
    onError: (err) => {
      setBusyMemberId(null);
      setErrorMsg(err.message || "Failed to update member role.");
    },
  });

  const removeMemberMutation = trpc.sharing.removeMember.useMutation({
    onSuccess: async () => {
      setErrorMsg(null);
      setBusyMemberId(null);
      await utils.sharing.getMembersAndInvites.invalidate({ listId });
    },
    onError: (err) => {
      setBusyMemberId(null);
      setErrorMsg(err.message || "Failed to remove collaborator.");
    },
  });

  const handleRoleChange = (memberId: string, role: "EDITOR" | "VIEWER") => {
    setErrorMsg(null);
    setBusyMemberId(memberId);
    updateRoleMutation.mutate({ memberId, role });
  };

  const handleRemoveMember = (memberId: string) => {
    setErrorMsg(null);
    setBusyMemberId(memberId);
    removeMemberMutation.mutate({ memberId });
  };

  return (
    <div className="space-y-3">
      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-2 rounded bg-red-50 text-red-700 text-xs border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Owner Entry */}
      <div className="flex items-center justify-between p-3 rounded-xl bg-orange-50/60 dark:bg-orange-500/10 border border-orange-200/80 dark:border-orange-500/25 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-full bg-orange-500 text-white font-semibold text-xs flex items-center justify-center shrink-0">
            {(owner.email.split("@")[0]?.slice(0, 2) || "O").toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-neutral-900 dark:text-zinc-100 truncate">
              {owner.email}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-zinc-400">
              Full list &amp; collaborator control
            </div>
          </div>
        </div>
        <Badge
          variant="outline"
          className="gap-1 text-[11px] font-semibold bg-white dark:bg-[#141417] text-orange-700 dark:text-orange-300 border-orange-300 dark:border-orange-500/40 shrink-0"
        >
          <Crown className="h-3 w-3" />
          Owner
        </Badge>
      </div>

      {/* Collaborator Members */}
      {members.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-200 dark:border-zinc-800 py-6 text-center">
          <p className="text-xs text-neutral-500 dark:text-zinc-400">
            No other collaborators have joined this list yet.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((member) => {
            const isBusy = busyMemberId === member.id;
            const displayName = member.email ?? member.userId;
            const initials = (
              displayName.split("@")[0]?.slice(0, 2) || "M"
            ).toUpperCase();
            return (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-full bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-200 font-semibold text-xs flex items-center justify-center shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-neutral-900 dark:text-zinc-100 truncate">
                      {displayName}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-neutral-500 dark:text-zinc-400">
                      {member.role === "EDITOR" ? (
                        <Shield className="h-3 w-3 text-orange-500" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                      <span>{member.role === "EDITOR" ? "Editor" : "Viewer"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOwner ? (
                    <>
                      <select
                        aria-label={`Role for ${displayName}`}
                        value={member.role}
                        disabled={isBusy}
                        onChange={(e) =>
                          handleRoleChange(
                            member.id,
                            e.target.value as "EDITOR" | "VIEWER"
                          )
                        }
                        className="h-8 text-xs rounded-lg border border-neutral-200 dark:border-zinc-700 bg-white dark:bg-[#141417] px-2.5 text-neutral-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                      >
                        <option value="EDITOR">Editor</option>
                        <option value="VIEWER">Viewer</option>
                      </select>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleRemoveMember(member.id)}
                        className="h-8 w-8 p-0 rounded-lg text-neutral-400 hover:text-red-600 hover:bg-red-50 dark:hover:text-red-400 dark:hover:bg-red-950/40"
                        title="Remove member"
                        aria-label={`Remove ${displayName}`}
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </>
                  ) : (
                    <Badge
                      variant="secondary"
                      className="text-[11px] font-medium bg-neutral-100 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300"
                    >
                      {member.role === "EDITOR" ? "Editor" : "Viewer"}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

