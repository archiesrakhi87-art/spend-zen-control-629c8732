import { createFileRoute, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { roleLabel } from "@/lib/roles";
import { acceptInvitation, getInvitationPreview } from "@/lib/members.functions";

export const Route = createFileRoute("/invite/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Join a workspace — SpendZen" },
      { name: "description", content: "Accept your SpendZen workspace invitation." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InvitePage,
});

const WORKSPACE_STORAGE_KEY = "spendzen.current_account_id";

function InvitePage() {
  const { token } = useParams({ from: "/invite/$token" });
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const preview = useServerFn(getInvitationPreview);
  const accept = useServerFn(acceptInvitation);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        navigate({ to: "/auth", search: { next: `/invite/${token}` } as any, replace: true });
        return;
      }
      setReady(true);
    });
  }, [navigate, token]);

  const { data, isLoading } = useQuery({
    queryKey: ["invite", token],
    queryFn: () => preview({ data: { token } }),
    enabled: ready,
  });

  const acceptMut = useMutation({
    mutationFn: () => accept({ data: { token } }),
    onSuccess: (res) => {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, res.account_id);
      toast.success(`You joined ${res.account_name}`);
      window.location.href = "/dashboard";
    },
    onError: (e: any) => toast.error(e?.message ?? "Couldn't accept this invitation"),
  });

  if (!ready || isLoading) {
    return (
      <div className="min-h-screen grid place-items-center p-6">
        <Skeleton className="h-48 w-full max-w-md" />
      </div>
    );
  }

  return (
    <div className="min-h-screen grid place-items-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent" /> Workspace invitation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!data?.valid ? (
            <>
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
                <span>{data?.reason ?? "This invitation link is not valid."}</span>
              </div>
              <Button variant="outline" onClick={() => navigate({ to: "/dashboard" })}>
                Go to dashboard
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm">
                You've been invited to join <span className="font-medium">{data.account_name}</span> as{" "}
                <span className="font-medium">{roleLabel(data.role)}</span>.
              </p>
              {!data.email_matches && (
                <p className="text-sm text-destructive">
                  This invitation was sent to {data.email}. Sign in with that email address to accept it.
                </p>
              )}
              <Button
                className="w-full"
                disabled={!data.email_matches || acceptMut.isPending}
                onClick={() => acceptMut.mutate()}
              >
                Accept invitation
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
