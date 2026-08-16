import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app/AppSidebar";
import { WorkspaceProvider } from "@/lib/workspace-context";
import { listMyAccounts } from "@/lib/accounts.functions";
import { Skeleton } from "@/components/ui/skeleton";
import { BillingStatusBanner } from "@/components/app/BillingStatusBanner";
import { PendingCheckout } from "@/components/app/PendingCheckout";
import { NotificationBell } from "@/components/app/NotificationBell";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/auth" });
    }
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const fetchAccounts = useServerFn(listMyAccounts);
  const [accounts, setAccounts] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    fetchAccounts()
      .then((a) => {
        if (!cancelled) setAccounts(a);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message ?? "Something went wrong loading your workspace.");
      });
    return () => {
      cancelled = true;
    };
  }, [fetchAccounts, attempt]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <div className="text-center space-y-3 max-w-sm">
          <AlertTriangle className="h-8 w-8 text-destructive mx-auto" />
          <p className="font-medium">Couldn't load your workspace</p>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button
            onClick={() => {
              setAccounts(null);
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (accounts === null) {
    return (
      <div className="min-h-screen p-8 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  if (accounts.length === 0) {
    if (typeof window !== "undefined") window.location.href = "/onboarding";
    return null;
  }

  return (
    <WorkspaceProvider accounts={accounts}>
      <SidebarProvider>
        <PendingCheckout />
        <div className="min-h-screen flex w-full">
          <AppSidebar />
          <div className="flex-1 flex flex-col min-w-0">
            <header className="h-12 flex items-center justify-between border-b bg-background sticky top-0 z-20">
              <SidebarTrigger className="ml-2" />
              <div className="mr-2">
                <NotificationBell />
              </div>
            </header>
            <BillingStatusBanner />
            <main className="flex-1 bg-muted/20">
              <Outlet />
            </main>
          </div>
        </div>
      </SidebarProvider>
    </WorkspaceProvider>
  );
}