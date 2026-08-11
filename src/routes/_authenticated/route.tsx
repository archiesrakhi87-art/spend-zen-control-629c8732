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

  useEffect(() => {
    let cancelled = false;
    fetchAccounts().then((a) => {
      if (!cancelled) setAccounts(a);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchAccounts]);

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
            <header className="h-12 flex items-center border-b bg-background sticky top-0 z-20">
              <SidebarTrigger className="ml-2" />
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