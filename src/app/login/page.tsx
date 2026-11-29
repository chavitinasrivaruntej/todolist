import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Sign In - Caize Todo",
  description: "Sign in to access your personal Todo workspaces",
};

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[#FAF6F2] dark:bg-[#0A0A0C]">
      <div className="w-full max-w-[440px]">
        <LoginForm />
      </div>
    </main>
  );
}
