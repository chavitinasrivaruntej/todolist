import * as React from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TodoDashboard } from "@/components/todos/todo-dashboard";

async function AuthenticatedDashboard() {
  await connection();
  let hasUser = false;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    hasUser = Boolean(user);
  } catch {
    hasUser = false;
  }

  if (!hasUser) {
    redirect("/login");
  }

  return <TodoDashboard />;
}

export default function HomePage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0A0A0C]">
          <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
        </div>
      }
    >
      <AuthenticatedDashboard />
    </React.Suspense>
  );
}
