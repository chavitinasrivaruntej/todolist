"use client";

import * as React from "react";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { InviteMemberForm } from "@/components/sharing/invite-member-form";
import { MemberList } from "@/components/sharing/member-list";
import { PendingInvitationsList } from "@/components/sharing/pending-invitations-list";
import { Share2, X, Users, UserPlus, Clock, Loader2, AlertCircle } from "lucide-react";

interface ShareListDialogProps {
  listId: string;
  listName: string;
  initialIsOwner?: boolean;
}

export function ShareListDialog({
  listId,
  listName,
  initialIsOwner = false,
}: ShareListDialogProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"invite" | "members" | "pending">("invite");
  const utils = trpc.useUtils();

  // Query members & invitations when dialog opens
  const {
    data,
    isLoading,
    isError,
    error,
  } = trpc.sharing.getMembersAndInvites.useQuery(
    { listId },
    {
      enabled: isOpen,
      refetchOnWindowFocus: false,
    }
  );

  const handlePrefetch = React.useCallback(() => {
    utils.sharing?.getMembersAndInvites?.prefetch?.({ listId });
  }, [utils, listId]);

  // Close on Escape key
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const memberCount = data?.members?.length ?? 0;
  const inviteCount = data?.invitations?.length ?? 0;
  const isOwner = data ? data.currentUserRole === "OWNER" : initialIsOwner;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsOpen(true)}
        onMouseEnter={handlePrefetch}
        onFocus={handlePrefetch}
        className="h-9 gap-2 rounded-lg text-xs font-medium border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] text-neutral-700 dark:text-zinc-200 hover:bg-neutral-50 dark:hover:bg-zinc-800/70 shadow-2xs"
      >
        <Share2 className="h-3.5 w-3.5 text-neutral-600 dark:text-zinc-300" />
        <span>Share</span>
      </Button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[2px] animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div className="relative w-full sm:max-w-[640px] h-full sm:h-auto sm:max-h-[90vh] rounded-none sm:rounded-2xl bg-white dark:bg-[#141417] shadow-2xl border-0 sm:border sm:border-neutral-200 sm:dark:border-zinc-800 overflow-hidden flex flex-col">
            {/* Header */}
            <div className="flex items-start justify-between px-6 pt-6 pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Users className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="share-dialog-title"
                    className="text-lg font-bold text-neutral-900 dark:text-zinc-100 leading-tight truncate"
                  >
                    Share &ldquo;{listName}&rdquo;
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
                    Manage access and collaborate with your team.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors shrink-0"
                aria-label="Close dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center border-b border-neutral-200 dark:border-zinc-800 px-6 gap-6 text-xs overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("invite")}
                className={`pb-3 pt-1 border-b-2 font-medium transition-colors whitespace-nowrap ${
                  activeTab === "invite"
                    ? "border-orange-500 text-orange-600 dark:text-orange-400 font-semibold"
                    : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Invite</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("members")}
                className={`pb-3 pt-1 border-b-2 font-medium transition-colors whitespace-nowrap ${
                  activeTab === "members"
                    ? "border-orange-500 text-orange-600 dark:text-orange-400 font-semibold"
                    : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  <span>Members ({memberCount + 1})</span>
                </div>
              </button>

              {isOwner && (
                <button
                  type="button"
                  onClick={() => setActiveTab("pending")}
                  className={`pb-3 pt-1 border-b-2 font-medium transition-colors whitespace-nowrap ${
                    activeTab === "pending"
                      ? "border-orange-500 text-orange-600 dark:text-orange-400 font-semibold"
                      : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    <span>Pending ({inviteCount})</span>
                  </div>
                </button>
              )}
            </div>

            {/* Content Area */}
            <div className="p-6 overflow-y-auto flex-1">
              {activeTab === "invite" && isOwner ? (
                <div className="space-y-4">
                  <InviteMemberForm
                    listId={listId}
                    onSuccess={() => {
                      // Stay on tab so the user can copy the invite link
                    }}
                  />
                </div>
              ) : isLoading ? (
                <div className="flex flex-col items-center justify-center py-10 space-y-2.5">
                  <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
                  <p className="text-xs text-neutral-500 dark:text-zinc-400">
                    Loading sharing settings...
                  </p>
                </div>
              ) : isError ? (
                <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error.message || "Failed to load sharing details."}</span>
                </div>
              ) : data ? (
                <>
                  {activeTab === "invite" && (
                    <div className="space-y-4">
                      {isOwner ? (
                        <InviteMemberForm
                          listId={listId}
                          onSuccess={() => {
                            // Stay on tab so the user can copy the invite link
                          }}
                        />
                      ) : (
                        <div className="rounded-xl border border-neutral-200 dark:border-zinc-800 bg-neutral-50 dark:bg-[#0A0A0C] p-6 text-center">
                          <p className="text-xs text-neutral-600 dark:text-zinc-400">
                            Only the list owner has permission to invite new collaborators.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === "members" && (
                    <MemberList
                      listId={listId}
                      owner={data.owner}
                      members={data.members}
                      isOwner={isOwner}
                    />
                  )}

                  {activeTab === "pending" && isOwner && (
                    <PendingInvitationsList
                      listId={listId}
                      invitations={data.invitations}
                    />
                  )}
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

