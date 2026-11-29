"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { LogOut, Loader2 } from "lucide-react";
import type { User as SupabaseUser } from "@supabase/supabase-js";

interface UserMenuProps {
  variant?: "compact" | "sidebar";
}

function getInitials(user: SupabaseUser): string {
  const meta = user.user_metadata || {};
  const name = (meta.name || meta.full_name || user.email || "U") as string;
  const parts = name.trim().split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function UserMenu({ variant = "compact" }: UserMenuProps) {
  const router = useRouter();
  const [user, setUser] = React.useState<SupabaseUser | null>(null);
  const [isSigningOut, setIsSigningOut] = React.useState(false);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } catch (err) {
      console.error("Sign out error:", err);
      setIsSigningOut(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-neutral-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const initials = getInitials(user);
  const meta = user.user_metadata || {};
  const displayName =
    (meta.name as string) ||
    (meta.full_name as string) ||
    user.email?.split("@")[0] ||
    "User";

  if (variant === "sidebar") {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 bg-neutral-50 dark:bg-zinc-900/70 border border-neutral-200/70 dark:border-zinc-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700 text-xs font-semibold dark:bg-orange-500/20 dark:text-orange-300"
            title={user.email ?? displayName}
          >
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-neutral-900 dark:text-zinc-100 truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-neutral-500 dark:text-zinc-400 truncate">
              {user.email}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="h-7 w-7 shrink-0 text-neutral-500 hover:text-red-600 hover:bg-red-50 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-red-950/40"
          title="Sign Out"
          aria-label="Sign Out"
        >
          {isSigningOut ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <LogOut className="h-3.5 w-3.5" />
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div
        className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-100 text-orange-700 text-xs font-semibold ring-1 ring-orange-200 dark:bg-orange-500/20 dark:text-orange-300 dark:ring-orange-500/30"
        title={user.email ?? displayName}
      >
        {initials}
      </div>

      <Button
        variant="ghost"
        size="sm"
        onClick={handleSignOut}
        disabled={isSigningOut}
        className="h-8 px-2 text-xs text-neutral-600 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
        title="Sign Out"
      >
        {isSigningOut ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <>
            <LogOut className="h-3.5 w-3.5 sm:mr-1" />
            <span className="hidden md:inline">Sign Out</span>
          </>
        )}
      </Button>
    </div>
  );
}
