import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto max-w-6xl px-6 py-10 grid gap-6 md:grid-cols-3 text-sm">
        <div>
          <div className="font-semibold text-foreground">SpendZen</div>
          <p className="mt-2 text-muted-foreground max-w-xs">
            Subscription spend management for teams and households. Without connecting your bank.
          </p>
        </div>
        <div className="flex flex-col gap-2 text-muted-foreground">
          <div className="font-medium text-foreground">Product</div>
          <Link to="/pricing" className="hover:text-foreground">Pricing</Link>
          <Link to="/auth" className="hover:text-foreground">Sign in</Link>
        </div>
        <div className="flex flex-col gap-2 text-muted-foreground">
          <div className="font-medium text-foreground">Legal</div>
          <Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-foreground">Terms of Service</Link>
          <Link to="/refunds" className="hover:text-foreground">Refund Policy</Link>
        </div>
      </div>
      <div className="border-t border-border/60 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} SpendZen, operated by Subscription Tracker. Financial data stays on your terms.
      </div>
    </footer>
  );
}