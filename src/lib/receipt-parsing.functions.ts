import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_RECEIPT_CHARS } from "./receipt-parsing";
import { extractReceiptFields } from "./receipt-parsing.server";

const parseSchema = z.object({
  account_id: z.string().uuid(),
  raw_email: z.string().trim().min(20).max(MAX_RECEIPT_CHARS),
});

export const parseReceiptEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(parseSchema)
  .handler(async ({ data, context }) => {
    const { data: membership, error } = await context.supabase
      .from("account_members")
      .select("id")
      .eq("account_id", data.account_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!membership) throw new Error("You do not have access to this workspace.");

    return extractReceiptFields(data.raw_email);
  });
