import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Receipt,
  LineChart,
  Settings,
  LogOut,
  ShieldCheck,
  Webhook,
  Users,
  History,
  ClipboardCheck,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { PlanIndicator } from "./PlanIndicator";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useWorkspace } from "@/lib/workspace-context";
import { getApprovalOverview } from "@/lib/approvals.functions";
import type { ApprovalRequestRow } from "@/lib/approvals";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Subscriptions", url: "/subscriptions", icon: Receipt },
  { title: "Insights", url: "/insights", icon: LineChart },
  { title: "Approvals", url: "/approvals", icon: ClipboardCheck },
  { title: "Members", url: "/members", icon: Users },
  { title: "Audit log", url: "/audit", icon: History },
  { title: "Webhooks", url: "/webhooks", icon: Webhook },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  const currentPath = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { currentAccount } = useWorkspace();
  const loadApprovals = useServerFn(getApprovalOverview);

  const { data: approvals } = useQuery({
    queryKey: ["approvals", currentAccount?.id],
    queryFn: () => loadApprovals({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
  });

  const pendingApprovals = approvals?.context.enabled
    ? ((approvals.requests ?? []) as ApprovalRequestRow[]).filter((r) => r.status === "pending").length
    : 0;

  async function handleSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-2 text-sidebar-foreground">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <span className="font-semibold group-data-[collapsible=icon]:hidden">SpendZen</span>
        </div>
        <div className="px-1 pb-1 group-data-[collapsible=icon]:hidden">
          <WorkspaceSwitcher />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={currentPath === item.url}>
                    <Link to={item.url}>
                      <item.icon className="h-4 w-4" />
                      <span>{item.title}</span>
                      {item.url === "/approvals" && pendingApprovals > 0 && (
                        <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                          {pendingApprovals}
                        </span>
                      )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border">
        <div className="px-1 pb-1">
          <PlanIndicator />
        </div>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}