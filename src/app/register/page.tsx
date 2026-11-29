import { RegisterForm } from "@/components/auth/register-form";

export const metadata = {
  title: "Create Account - Caize Todo",
  description: "Create your personal Todo workspace account",
};

export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[#FAF6F2] dark:bg-[#0A0A0C]">
      <div className="w-full max-w-[440px]">
        <RegisterForm />
      </div>
    </main>
  );
}
