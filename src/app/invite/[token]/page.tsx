import * as React from "react";
import { Loader2 } from "lucide-react";
import { InvitationAcceptCard } from "@/components/sharing/invitation-accept-card";

export const metadata = {
  title: "List Invitation - Caize Todo",
  description: "Accept an invitation to collaborate on a todo list",
};

async function InviteTokenResolver({
  paramsPromise,
}: {
  paramsPromise: Promise<{ token: string }>;
}) {
  const { token } = await paramsPromise;
  return <InvitationAcceptCard token={token} />;
}

export default function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[#FAF6F2] dark:bg-[#0A0A0C]">
      <div className="w-full max-w-[680px]">
        <React.Suspense
          fallback={
            <div className="w-full rounded-2xl bg-white dark:bg-[#141417] border border-neutral-200/80 dark:border-zinc-800 shadow-lg p-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
              <span className="text-sm text-neutral-500 dark:text-zinc-400">
                Loading invitation...
              </span>
            </div>
          }
        >
          <InviteTokenResolver paramsPromise={params} />
        </React.Suspense>
      </div>
    </main>
  );
}
