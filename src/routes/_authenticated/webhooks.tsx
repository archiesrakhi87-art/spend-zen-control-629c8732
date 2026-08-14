import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, XCircle, AlertTriangle, RefreshCw, Webhook } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useWorkspace } from "@/lib/workspace-context";
import { listStripeWebhookEvents } from "@/lib/webhook-log.functions";

const WEBHOOK_PATH = "/api/public/webhooks/stripe";

export const Route = createFileRoute("/_authenticated/webhooks")({
  head: () => ({
    meta: [
      { title: "Webhook verification — SpendZen" },
      { name: "description", content: "Confirm Stripe webhook deliveries with recent event IDs and signatures." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WebhooksPage,
});

const STATUS_META: Record<string, { label: string; variant: "default" | "secondary" | "destructive"; icon: typeof CheckCircle2 }> = {
  processed: { label: "Processed", variant: "default", icon: CheckCircle2 },
  rejected: { label: "Rejected", variant: "destructive", icon: XCircle },
  failed: { label: "Handler error", variant: "destructive", icon: AlertTriangle },
};

function WebhooksPage() {
  const { currentAccount } = useWorkspace();
  const listEvents = useServerFn(listStripeWebhookEvents);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["stripe-webhook-events", currentAccount?.id],
    queryFn: () => listEvents({ data: { account_id: currentAccount!.id } }),
    enabled: !!currentAccount,
    refetchInterval: 15000,
  });

  if (!currentAccount) return null;

  const endpointUrl = typeof window !== "undefined" ? `${window.location.origin}${WEBHOOK_PATH}` : WEBHOOK_PATH;
  const entries = data?.entries ?? [];

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-4xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Webhook verification</h1>
          <p className="text-sm text-muted-foreground">
            The most recent Stripe events this app received, with their signature status.
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Endpoint</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <code className="block rounded-md bg-muted px-3 py-2 text-sm break-all">{endpointUrl}</code>
          <p className="text-xs text-muted-foreground">
            Point your Stripe webhook endpoint here. Every delivery is signature-checked before it is applied.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Recent deliveries</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : data && !data.authorized ? (
            <p className="text-sm text-muted-foreground">
              Only workspace owners and admins can view webhook deliveries.
            </p>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                <Webhook className="h-6 w-6" />
              </span>
              <div className="mt-3 font-medium">No events received yet</div>
              <p className="text-sm text-muted-foreground">
                Send a test event from Stripe to this endpoint and it will appear here within seconds.
              </p>
            </div>
          ) : (
            <ul className="divide-y">
              {entries.map((e) => {
                const meta = STATUS_META[e.status] ?? {
                  label: e.status,
                  variant: "secondary" as const,
                  icon: AlertTriangle,
                };
                const Icon = meta.icon;
                return (
                  <li key={e.id} className="py-3 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={meta.variant} className="gap-1">
                        <Icon className="h-3 w-3" /> {meta.label}
                      </Badge>
                      <span className="font-medium">{e.event_type ?? "unknown event"}</span>
                      {e.livemode !== null && (
                        <Badge variant="outline">{e.livemode ? "live" : "test"}</Badge>
                      )}
                      <span className="ml-auto text-xs text-muted-foreground">
                        {new Date(e.received_at).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground break-all">
                      Event ID: <code>{e.event_id ?? "—"}</code>
                    </div>
                    <div className="text-xs text-muted-foreground break-all">
                      Signature: <code>{e.signature_preview ?? "missing"}</code>{" "}
                      {e.signature_valid ? "(verified)" : "(not verified)"}
                    </div>
                    {e.error_message && (
                      <div className="text-xs text-destructive break-all">{e.error_message}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
