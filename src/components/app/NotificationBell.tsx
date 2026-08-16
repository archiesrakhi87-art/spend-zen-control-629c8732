import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CalendarClock, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useWorkspace } from "@/lib/workspace-context";
import { formatDate } from "@/lib/format";
import {
  NOTIFICATION_POLL_MS,
  NOTIFICATION_TYPES,
  type NotificationRow,
} from "@/lib/notifications";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/notifications.functions";

const QUERY_KEY = "notifications";

export function NotificationBell() {
  const { currentAccount } = useWorkspace();
  const fetchList = useServerFn(listNotifications);
  const markRead = useServerFn(markNotificationRead);
  const markAll = useServerFn(markAllNotificationsRead);
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: [QUERY_KEY, currentAccount?.id],
    queryFn: () => fetchList({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
    refetchInterval: NOTIFICATION_POLL_MS,
  });

  const notifications = (data ?? []) as NotificationRow[];
  const unread = useMemo(() => notifications.filter((n) => !n.read_at).length, [notifications]);

  const invalidate = () => qc.invalidateQueries({ queryKey: [QUERY_KEY, currentAccount?.id] });

  const readOne = useMutation({
    mutationFn: (id: string) => markRead({ data: { id } }),
    onSuccess: invalidate,
  });
  const readAll = useMutation({
    mutationFn: () => markAll({ data: { account_id: currentAccount!.id } }),
    onSuccess: invalidate,
  });

  if (!currentAccount) return null;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-3 py-2">
          <span className="text-sm font-medium">Notifications</span>
          {unread > 0 && (
            <Button variant="ghost" size="sm" onClick={() => readAll.mutate()} disabled={readAll.isPending}>
              Mark all read
            </Button>
          )}
        </div>
        <ScrollArea className="max-h-80">
          {notifications.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              You're all caught up. Renewal and price-increase alerts show up here.
            </p>
          ) : (
            <ul className="divide-y">
              {notifications.map((n) => {
                const Icon = n.type === NOTIFICATION_TYPES.priceIncrease ? TrendingUp : CalendarClock;
                return (
                  <li key={n.id} className={n.read_at ? "" : "bg-primary/5"}>
                    <Link
                      to="/subscriptions"
                      onClick={() => !n.read_at && readOne.mutate(n.id)}
                      className="flex gap-3 px-3 py-3 text-left hover:bg-muted/50"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{n.title}</span>
                        <span className="block text-xs text-muted-foreground">{n.body}</span>
                        <span className="mt-1 block text-[11px] text-muted-foreground">{formatDate(n.created_at)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
