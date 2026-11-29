import type { Metadata } from "next";
import "./globals.css";
import { TRPCProvider } from "@/components/providers/trpc-provider";

export const metadata: Metadata = {
  title: "Caize Todo",
  description: "Clean, modern collaborative task management",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="min-h-full antialiased">
      <body className="min-h-full bg-[#FAFAFA] text-[#111827] dark:bg-[#0A0A0C] dark:text-zinc-100 font-sans">
        <TRPCProvider>{children}</TRPCProvider>
      </body>
    </html>
  );
}
