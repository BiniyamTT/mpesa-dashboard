"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { UserNav } from "@/components/user-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/hooks/use-auth";
import { Toaster } from "sonner"; // <--- NEW IMPORT

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  // Protect the route: redirects non-authenticated users to /login
  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.push("/login");
    }
  }, [loading, isAuthenticated, router]);

  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!isAuthenticated) return null;

  // Render the protected dashboard layout
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden w-64 border-r bg-muted/40 md:block flex-shrink-0">
        <div className="flex h-16 items-center border-b px-4 font-bold text-primary text-lg">
          M-PESA Gateway
        </div>
        <div className="p-4">
          <AppSidebar />
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-auto">
        <header className="flex h-16 items-center justify-end gap-4 border-b px-6 bg-card">
          <ThemeToggle />
          <UserNav />
        </header>
        <div className="flex-1 p-6 md:p-8">{children}</div>
      </main>
      
      {/* Sonner Toaster component added here */}
      <Toaster position="bottom-right" />
    </div>
  );
}