import { createFileRoute, useNavigate, useSearch, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShieldCheck, AlertTriangle } from "lucide-react";
import { checkSupabaseEnv, verifySupabaseEnv, type SupabaseEnvStatus } from "@/lib/env-check";

const searchSchema = z.object({
  mode: z.enum(["signin", "signup", "forgot", "reset"]).optional(),
  next: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — SpendZen" },
      { name: "description", content: "Sign in or create your SpendZen workspace." },
      { property: "og:title", content: "Sign in — SpendZen" },
      { property: "og:description", content: "Sign in or create your SpendZen workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (s) => searchSchema.parse(s),
  component: AuthPage,
});

function AuthPage() {
  const search = useSearch({ from: "/auth" });
  const navigate = useNavigate();
  const initialEnvStatus = checkSupabaseEnv();
  const [envStatus, setEnvStatus] = useState<SupabaseEnvStatus>(initialEnvStatus);
  const [checkingEnv, setCheckingEnv] = useState(initialEnvStatus.ok);
  const [mode, setMode] = useState<"signin" | "signup" | "forgot" | "reset">(
    search.mode === "signup" || search.mode === "forgot" || search.mode === "reset"
      ? search.mode
      : "signin",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!initialEnvStatus.ok) return;

    let cancelled = false;
    verifySupabaseEnv().then((status) => {
      if (cancelled) return;
      setEnvStatus(status);
      setCheckingEnv(false);
    });

    return () => {
      cancelled = true;
    };
  }, [initialEnvStatus.ok]);

  useEffect(() => {
    if (!envStatus.ok || checkingEnv) return;
    // Supabase sends password-reset users back with a recovery token in the URL hash.
    // OAuth redirects (e.g. Google) also land here with tokens in the URL hash, parsed
    // asynchronously — SIGNED_IN/INITIAL_SESSION must be handled, not just the initial
    // getUser() check below, or a freshly-established session goes unnoticed.
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      console.log("[auth] onAuthStateChange:", event, session?.user?.id ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setMode("reset");
      } else if ((event === "SIGNED_IN" || event === "INITIAL_SESSION") && session?.user && mode !== "reset") {
        navigate({ to: (search.next as any) || "/dashboard", replace: true });
      }
    });
    if (mode !== "reset") {
      supabase.auth.getUser().then(({ data, error }) => {
        if (error && !error.message.toLowerCase().includes("session missing")) {
          console.error("[auth] getUser() error:", error.message, error);
        }
        if (data.user) navigate({ to: (search.next as any) || "/dashboard", replace: true });
      });
    }
    return () => sub.subscription.unsubscribe();
  }, [navigate, search.next, mode, envStatus.ok, checkingEnv]);

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!envStatus.ok || checkingEnv) {
      toast.error(envStatus.ok ? "Checking deployment configuration…" : envStatus.reason);
      return;
    }
    setLoading(true);
    try {
      if (mode === "forgot") {
        const parsed = z.object({ email: z.string().trim().email() }).safeParse({ email });
        if (!parsed.success) throw new Error(parsed.error.issues[0].message);
        const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
          redirectTo: window.location.origin + "/auth?mode=reset",
        });
        if (error) throw error;
        toast.success("Check your inbox for a reset link");
        setMode("signin");
      } else if (mode === "reset") {
        const parsed = z.object({
          password: z.string().min(8, "Password must be at least 8 characters"),
        }).safeParse({ password });
        if (!parsed.success) throw new Error(parsed.error.issues[0].message);
        const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
        if (error) throw error;
        toast.success("Password updated");
        navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        const parsed = z.object({
          email: z.string().trim().email(),
          password: z.string().min(8, "Password must be at least 8 characters"),
        }).safeParse({ email, password });
        if (!parsed.success) throw new Error(parsed.error.issues[0].message);
        const { error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: window.location.origin + "/onboarding" },
        });
        if (error) throw error;
        toast.success("Check your inbox to confirm your email");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        navigate({ to: (search.next as any) || "/dashboard", replace: true });
      }
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    if (!envStatus.ok || checkingEnv) {
      toast.error(envStatus.ok ? "Checking deployment configuration…" : envStatus.reason);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/auth" },
      });
      if (error) throw error;
      // On success the browser navigates away to Google immediately.
    } catch (err: any) {
      toast.error(err.message ?? "Google sign-in failed");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="hidden md:flex flex-col justify-between bg-primary text-primary-foreground p-10">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <span className="grid h-8 w-8 place-items-center rounded-md bg-white/10">
            <ShieldCheck className="h-4 w-4" />
          </span>
          SpendZen
        </Link>
        <div>
          <h2 className="text-3xl font-semibold leading-tight">Track every subscription — without linking your bank.</h2>
          <p className="mt-3 opacity-80">The trustworthy way to see recurring spend for your team or your household.</p>
        </div>
        <p className="text-xs opacity-70">© {new Date().getFullYear()} SpendZen</p>
      </div>
      <div className="flex items-center justify-center p-6">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>
              {mode === "signup"
                ? "Create your account"
                : mode === "forgot"
                ? "Reset your password"
                : mode === "reset"
                ? "Set a new password"
                : "Welcome back"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!envStatus.ok && (
              <div className="flex gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{envStatus.reason}</p>
              </div>
            )}
            {mode !== "forgot" && mode !== "reset" && (
              <>
                <Button variant="outline" className="w-full" onClick={handleGoogle} disabled={loading || checkingEnv || !envStatus.ok}>
                  {checkingEnv ? "Checking connection…" : "Continue with Google"}
                </Button>
                <div className="relative text-center text-xs text-muted-foreground">
                  <span className="bg-card px-2 relative z-10">or with email</span>
                  <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-border" />
                </div>
              </>
            )}
            <form onSubmit={handleEmail} className="space-y-3">
              {mode !== "reset" && (
                <div className="grid gap-1">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              )}
              {mode !== "forgot" && (
                <div className="grid gap-1">
                  <Label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</Label>
                  <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} />
                </div>
              )}
              <Button type="submit" className="w-full" disabled={loading || checkingEnv || !envStatus.ok}>
                {loading
                  ? "Please wait…"
                  : mode === "signup"
                  ? "Create account"
                  : mode === "forgot"
                  ? "Send reset link"
                  : mode === "reset"
                  ? "Update password"
                  : "Sign in"}
              </Button>
            </form>
            <div className="text-center text-sm text-muted-foreground space-y-1">
              {mode === "signin" && (
                <>
                  <p><button className="text-primary" onClick={() => setMode("forgot")}>Forgot password?</button></p>
                  <p>New here? <button className="text-primary" onClick={() => setMode("signup")}>Create an account</button></p>
                </>
              )}
              {mode === "signup" && (
                <p>Already have an account? <button className="text-primary" onClick={() => setMode("signin")}>Sign in</button></p>
              )}
              {(mode === "forgot" || mode === "reset") && (
                <p><button className="text-primary" onClick={() => setMode("signin")}>Back to sign in</button></p>
              )}
            </div>
            <p className="text-center text-xs text-muted-foreground">
              By continuing, you agree to our <Link to="/terms" className="underline">Terms</Link> and <Link to="/privacy" className="underline">Privacy Policy</Link>.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}