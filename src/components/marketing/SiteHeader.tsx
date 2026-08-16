import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-4 border-ink bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground">
          <span className="grid h-9 w-9 place-items-center border-2 border-ink bg-brand-orange text-on-brand shadow-hard-sm">
            <ShieldCheck className="h-4 w-4" />
          </span>
          SpendZen
        </Link>
        <nav className="hidden items-center gap-6 md:flex text-sm font-medium text-muted-foreground">
          <Link to="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
          <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
          <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
          <Link to="/refunds" className="hover:text-foreground transition-colors">Refunds</Link>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link to="/auth">Sign in</Link>
          </Button>
          <Button asChild size="sm" className="press border-2 border-ink shadow-hard-sm">
            <Link to="/auth" search={{ mode: "signup" } as never}>Start free</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}