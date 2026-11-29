"use client";

import * as React from "react";
import { trpc } from "@/lib/trpc/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Loader2,
  Mail,
  Send,
  CheckCircle,
  AlertTriangle,
  Copy,
  Pencil,
  Eye,
  ChevronDown,
  Check,
} from "lucide-react";

interface InviteMemberFormProps {
  listId: string;
  onSuccess?: () => void;
}

const ROLE_OPTIONS: Array<{
  value: "EDITOR" | "VIEWER";
  label: string;
  description: string;
}> = [
  {
    value: "EDITOR",
    label: "Editor",
    description: "Can manage tasks and permitted list content.",
  },
  {
    value: "VIEWER",
    label: "Viewer",
    description: "Read-only access to view tasks and activity.",
  },
];

export function InviteMemberForm({ listId, onSuccess }: InviteMemberFormProps) {
  const [email, setEmail] = React.useState("");
  const [role, setRole] = React.useState<"EDITOR" | "VIEWER">("EDITOR");
  const [roleMenuOpen, setRoleMenuOpen] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successInfo, setSuccessInfo] = React.useState<{
    url: string;
    email: string;
  } | null>(null);
  const [copied, setCopied] = React.useState(false);

  const utils = trpc.useUtils();

  const inviteMutation = trpc.sharing.invite.useMutation({
    onSuccess: (data) => {
      setEmail("");
      setErrorMsg(null);
      setSuccessInfo({ url: data.invitationUrl, email });
      utils.sharing.getMembersAndInvites.invalidate({ listId });
      onSuccess?.();
    },
    onError: (err) => {
      setErrorMsg(err.message || "Failed to dispatch invitation.");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessInfo(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setErrorMsg("Please provide an email address.");
      return;
    }

    inviteMutation.mutate({
      listId,
      email: trimmed,
      role,
    });
  };

  const handleCopyLink = async () => {
    if (!successInfo?.url) return;
    try {
      await navigator.clipboard.writeText(successInfo.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const selectedRole =
    ROLE_OPTIONS.find((opt) => opt.value === role) ?? ROLE_OPTIONS[0];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h4 className="text-sm font-bold text-neutral-900 dark:text-zinc-100">
          Invite collaborators
        </h4>
        <p className="text-xs text-neutral-500 dark:text-zinc-400 mt-0.5">
          Invite someone to collaborate on this list.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 text-red-700 text-xs border border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900/60"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successInfo && (
        <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 text-xs border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60 space-y-2.5">
          <div className="flex items-center gap-1.5 font-medium">
            <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span>Invitation created for {successInfo.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Input
              readOnly
              value={successInfo.url}
              className="text-xs font-mono h-8 bg-white dark:bg-[#141417] border-emerald-200 dark:border-emerald-900/60"
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 shrink-0 gap-1 text-xs rounded-lg border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/60 dark:hover:bg-emerald-900/40"
              onClick={handleCopyLink}
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <label
          htmlFor="invite-email-input"
          className="block text-xs font-semibold text-neutral-800 dark:text-zinc-200"
        >
          Email address
        </label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400 dark:text-zinc-500 pointer-events-none" />
          <Input
            id="invite-email-input"
            type="email"
            placeholder="Enter email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={inviteMutation.isPending}
            className="h-10 pl-9 rounded-xl border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] text-sm text-neutral-900 dark:text-zinc-100 placeholder:text-neutral-400 dark:placeholder:text-zinc-500 focus-visible:ring-orange-500/30 focus-visible:border-orange-500"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5 relative">
        <label className="block text-xs font-semibold text-neutral-800 dark:text-zinc-200">
          Access role
        </label>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={roleMenuOpen}
          aria-label="Access role"
          disabled={inviteMutation.isPending}
          onClick={() => setRoleMenuOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#0A0A0C] hover:border-neutral-300 dark:hover:border-zinc-700 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-neutral-100 dark:bg-zinc-800/80 text-neutral-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
              {selectedRole.value === "EDITOR" ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-neutral-900 dark:text-zinc-100 leading-tight">
                {selectedRole.label}
              </div>
              <div className="text-xs text-neutral-500 dark:text-zinc-400 truncate">
                {selectedRole.description}
              </div>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 text-neutral-400 dark:text-zinc-500 shrink-0 transition-transform ${
              roleMenuOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {roleMenuOpen && (
          <div
            role="listbox"
            aria-label="Select access role"
            className="mt-1.5 rounded-xl border border-neutral-200 dark:border-zinc-800 bg-white dark:bg-[#141417] shadow-lg overflow-hidden divide-y divide-neutral-100 dark:divide-zinc-800/80"
          >
            {ROLE_OPTIONS.map((option) => {
              const isSelected = role === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setRole(option.value);
                    setRoleMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "bg-orange-50/80 dark:bg-orange-500/10"
                      : "hover:bg-neutral-50 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected
                          ? "bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400"
                          : "bg-neutral-100 text-neutral-600 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      {option.value === "EDITOR" ? (
                        <Pencil className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900 dark:text-zinc-100">
                        {option.label}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-zinc-400">
                        {option.description}
                      </div>
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="h-4 w-4 text-orange-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Button
        type="submit"
        disabled={inviteMutation.isPending || !email.trim()}
        className="w-full h-10 gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm shadow-xs transition-colors disabled:opacity-50"
      >
        {inviteMutation.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Sending invitation...
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            Send invitation
          </>
        )}
      </Button>
    </form>
  );
}

