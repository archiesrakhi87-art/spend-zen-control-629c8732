import { Link } from "@tanstack/react-router";

export function SiteFooter() {
  return (
    <footer className="border-t-4 border-ink bg-ink text-background">
      <div className="mx-auto max-w-6xl px-6 py-10 grid gap-6 md:grid-cols-3 text-sm">
        <div>
          <div className="font-display text-xl font-bold text-brand-orange">SpendZen</div>
          <p className="mt-2 max-w-xs opacity-70">
            Subscription spend management for teams and households. Without connecting your bank.
          </p>
        </div>
        <div className="flex flex-col gap-2 opacity-70">
          <div className="font-display font-bold uppercase tracking-widest text-brand-amber opacity-100">Product</div>
          <Link to="/pricing" className="hover:text-brand-amber transition-colors">Pricing</Link>
          <Link to="/guides/how-to-cancel-subscriptions" className="hover:text-brand-amber transition-colors">
            How to cancel subscriptions
          </Link>
          <Link to="/auth" className="hover:text-brand-amber transition-colors">Sign in</Link>
        </div>
        <div className="flex flex-col gap-2 opacity-70">
          <div className="font-display font-bold uppercase tracking-widest text-brand-pink opacity-100">Legal</div>
          <Link to="/privacy" className="hover:text-brand-pink transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-brand-pink transition-colors">Terms of Service</Link>
          <Link to="/refunds" className="hover:text-brand-pink transition-colors">Refund Policy</Link>
        </div>
      </div>
      <div className="border-t border-background/15 py-4 text-center text-xs opacity-60">
        © {new Date().getFullYear()} SpendZen, operated by Subscription Tracker. Financial data stays on your terms.
      </div>
    </footer>
  );
}