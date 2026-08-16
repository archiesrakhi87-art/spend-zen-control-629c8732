import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Upload, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { parseReceiptEmail } from "@/lib/receipt-parsing.functions";
import { MAX_RECEIPT_CHARS, type ParsedReceipt } from "@/lib/receipt-parsing";

const CONFIDENCE_MESSAGE: Record<ParsedReceipt["confidence"], string> = {
  high: "Details extracted — review and save.",
  medium: "Some details were unclear — please double-check them.",
  low: "This may not be a subscription receipt — check every field before saving.",
};

/** Step 1 of receipt import: paste or upload an email, then hand the parsed fields to the review form. */
export function ImportReceiptDialog({
  open,
  onOpenChange,
  accountId,
  onParsed,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  accountId: string;
  onParsed: (result: ParsedReceipt) => void;
}) {
  const [raw, setRaw] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const parse = useServerFn(parseReceiptEmail);

  const mut = useMutation({
    mutationFn: () => parse({ data: { account_id: accountId, raw_email: raw.trim().slice(0, MAX_RECEIPT_CHARS) } }),
    onSuccess: (result) => {
      toast[result.confidence === "low" ? "warning" : "success"](CONFIDENCE_MESSAGE[result.confidence]);
      setRaw("");
      onOpenChange(false);
      onParsed(result);
    },
    onError: (e: any) => toast.error(e?.message ?? "Could not read that receipt."),
  });

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setRaw(text.slice(0, MAX_RECEIPT_CHARS));
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!mut.isPending) onOpenChange(o); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import from email receipt</DialogTitle>
          <DialogDescription>
            Paste a billing receipt email (or upload a .eml / .txt file). We read the vendor, amount, billing
            frequency and next renewal date — nothing is saved until you confirm.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="receipt">Receipt email</Label>
            <Button type="button" variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4" /> Upload file
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".eml,.txt,message/rfc822,text/plain"
              className="hidden"
              onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }}
            />
          </div>
          <Textarea
            id="receipt"
            rows={10}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={"Subject: Your Netflix receipt\n\nWe charged $15.99 to your card. Your next billing date is 12 September 2026."}
          />
          <p className="text-xs text-muted-foreground">
            The email text is sent to our AI for extraction and is not stored.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={mut.isPending}>Cancel</Button>
          <Button onClick={() => mut.mutate()} disabled={mut.isPending || raw.trim().length < 20}>
            <Sparkles className="h-4 w-4" />
            {mut.isPending ? "Reading…" : "Parse receipt"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
