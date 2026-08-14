/**
 * Minimal Stripe REST client routed through Lovable's managed payments gateway
 * (no SDK — keeps the Worker bundle edge-safe).
 * Server-only: never import this from browser code.
 */
const STRIPE_API = "https://connector-gateway.lovable.dev/stripe/v1";

export type StripeEnv = "sandbox" | "live";

export class StripeNotConfiguredError extends Error {
  constructor() {
    super("Payments are not configured for this project yet.");
    this.name = "StripeNotConfiguredError";
  }
}

/** Which managed environment to talk to: live when live keys exist in production. */
export function currentStripeEnv(): StripeEnv {
  return process.env["NODE_ENV"] === "production" && process.env["STRIPE_LIVE_API_KEY"] ? "live" : "sandbox";
}

function connectionApiKey(env: StripeEnv = currentStripeEnv()): string {
  const key = env === "live" ? process.env["STRIPE_LIVE_API_KEY"] : process.env["STRIPE_SANDBOX_API_KEY"];
  if (!key) throw new StripeNotConfiguredError();
  return key;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env["STRIPE_SANDBOX_API_KEY"] || process.env["STRIPE_LIVE_API_KEY"]);
}

/** Flattens nested objects/arrays into Stripe's bracket form-encoding. */
function encode(params: Record<string, unknown>, prefix = ""): string[] {
  const out: string[] = [];
  for (const [rawKey, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;
    const key = prefix ? `${prefix}[${rawKey}]` : rawKey;
    if (Array.isArray(value)) {
      value.forEach((item, i) => {
        if (item !== null && typeof item === "object") {
          out.push(...encode(item as Record<string, unknown>, `${key}[${i}]`));
        } else {
          out.push(`${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(String(item))}`);
        }
      });
    } else if (typeof value === "object") {
      out.push(...encode(value as Record<string, unknown>, key));
    } else {
      out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
    }
  }
  return out;
}

export async function stripeRequest<T = any>(
  path: string,
  options: {
    method?: "GET" | "POST";
    params?: Record<string, unknown>;
    idempotencyKey?: string;
    env?: StripeEnv;
  } = {},
): Promise<T> {
  const { method = "POST", params = {}, idempotencyKey, env = currentStripeEnv() } = options;
  const apiKey = connectionApiKey(env);
  const lovableApiKey = process.env["LOVABLE_API_KEY"];
  if (!lovableApiKey) throw new StripeNotConfiguredError();
  const body = encode(params).join("&");
  const url = method === "GET" && body ? `${STRIPE_API}${path}?${body}` : `${STRIPE_API}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
    "X-Connection-Api-Key": apiKey,
    "Lovable-API-Key": lovableApiKey,
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: method === "GET" ? undefined : body,
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") throw new Error(`Stripe request timed out (15s): ${path}`);
    throw new Error(`Stripe request failed: ${err?.message ?? "network error"}`);
  } finally {
    clearTimeout(timeout);
  }
  const json = (await res.json()) as any;
  if (!res.ok) {
    throw new Error(json?.error?.message ?? `Stripe request failed (${res.status})`);
  }
  return json as T;
}

/** Constant-time comparison of two hex strings. */
function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

const WEBHOOK_TOLERANCE_SECONDS = 300;

/** Verifies a `Stripe-Signature` header. Returns the parsed event, or throws. */
export async function verifyStripeWebhook(
  rawBody: string,
  signatureHeader: string | null,
  env: StripeEnv = currentStripeEnv(),
): Promise<any> {
  const secret =
    (env === "live" ? process.env["PAYMENTS_LIVE_WEBHOOK_SECRET"] : process.env["PAYMENTS_SANDBOX_WEBHOOK_SECRET"]) ??
    process.env["STRIPE_WEBHOOK_SECRET"];
  if (!secret) throw new Error("Missing payments webhook signing secret");
  if (!signatureHeader) throw new Error("Missing Stripe-Signature header");

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const idx = p.indexOf("=");
      return [p.slice(0, idx).trim(), p.slice(idx + 1).trim()];
    }),
  ) as Record<string, string>;

  const timestamp = parts["t"];
  const provided = parts["v1"];
  if (!timestamp || !provided) throw new Error("Malformed Stripe-Signature header");

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) throw new Error("Stripe signature timestamp outside tolerance");

  const expected = await hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  if (!safeEqualHex(expected, provided)) throw new Error("Invalid Stripe signature");

  return JSON.parse(rawBody);
}