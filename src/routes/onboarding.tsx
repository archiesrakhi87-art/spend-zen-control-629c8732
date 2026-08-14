import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Briefcase, Home, ShieldCheck, Check } from "lucide-react";
import { createAccount } from "@/lib/accounts.functions";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Welcome — SpendZen" },
      { name: "description", content: "Set up your SpendZen workspace in a few steps." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const create = useServerFn(createAccount);
  const [step, setStep] = useState(1);
  const [mode, setMode] = useState<"personal" | "business" | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) navigate({ to: "/auth", search: { next: "/onboarding" } as never, replace: true });
    });
  }, [navigate]);

  const mut = useMutation({
    mutationFn: async () => {
      if (!mode) throw new Error("Choose a mode");
      if (!name.trim()) throw new Error("Enter a workspace name");
      return create({ data: { name: name.trim(), account_type: mode } });
    },
    onSuccess: () => {
      toast.success("Workspace created");
      navigate({ to: "/dashboard" });
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-6">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="h-5 w-5" />
            <span className="text-sm font-medium">SpendZen setup</span>
          </div>
          <CardTitle>Let's set up your workspace</CardTitle>
          <Progress value={step === 1 ? 33 : step === 2 ? 66 : 100} className="mt-2" />
        </CardHeader>
        <CardContent className="space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Choose the mode that fits you. You can add the other later.</p>
              <div className="grid gap-4 md:grid-cols-2">
                <ModeCard
                  active={mode === "personal"}
                  onClick={() => setMode("personal")}
                  icon={<Home className="h-5 w-5" />}
                  title="Personal & Household"
                  desc="For individuals and families tracking subscriptions together."
                />
                <ModeCard
                  active={mode === "business"}
                  onClick={() => setMode("business")}
                  icon={<Briefcase className="h-5 w-5" />}
                  title="Business"
                  desc="For SMB finance managers, admins, and team leads."
                />
              </div>
              <div className="flex justify-end">
                <Button disabled={!mode} onClick={() => setStep(2)}>Continue</Button>
              </div>
            </div>
          )}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid gap-1">
                <Label htmlFor="wname">Workspace name</Label>
                <Input
                  id="wname"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={mode === "business" ? "Acme Inc." : "The Smith Household"}
                  maxLength={80}
                />
                <p className="text-xs text-muted-foreground">You can rename this later.</p>
              </div>
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
                <Button onClick={() => setStep(3)} disabled={!name.trim()}>Continue</Button>
              </div>
            </div>
          )}
          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-md border border-border p-4 bg-muted/30">
                <div className="flex items-center gap-2 font-medium">
                  <Check className="h-4 w-4 text-accent" /> You're all set
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  We'll drop you on the dashboard where you can add your first subscription. No bank connection needed.
                </p>
              </div>
              <div className="flex justify-between">
                <Button variant="ghost" onClick={() => setStep(2)}>Back</Button>
                <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
                  {mut.isPending ? "Creating…" : "Enter workspace"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ModeCard({ active, onClick, icon, title, desc }: { active: boolean; onClick: () => void; icon: React.ReactNode; title: string; desc: string }) {
  return (
    <button
      onClick={onClick}
      type="button"
      aria-pressed={active}
      aria-label={`Choose ${title} mode — ${desc}`}
      className={`text-left rounded-lg border p-4 transition-colors ${active ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}
    >
      <span className={`grid h-10 w-10 place-items-center rounded-md mb-3 ${active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
        {icon}
      </span>
      <div className="font-semibold">{title}</div>
      <div className="text-sm text-muted-foreground mt-1">{desc}</div>
    </button>
  );
}