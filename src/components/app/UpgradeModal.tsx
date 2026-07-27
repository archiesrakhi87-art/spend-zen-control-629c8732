import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";

export function UpgradeModal({ open, onOpenChange, planName }: { open: boolean; onOpenChange: (o: boolean) => void; planName?: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="grid h-12 w-12 place-items-center rounded-full bg-accent/10 text-accent mb-2">
            <Sparkles className="h-5 w-5" />
          </div>
          <DialogTitle>Billing is coming soon</DialogTitle>
          <DialogDescription>
            {planName ? `The ${planName} plan` : "Paid plans"} will unlock through secure checkout once billing is enabled.
            Your account will keep working on the Free plan in the meantime — no surprises.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end">
          <Button onClick={() => onOpenChange(false)}>Got it</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}