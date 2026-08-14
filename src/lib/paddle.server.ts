/**
 * Minimal Paddle REST client routed through Lovable's managed payments gateway.
 * Server-only: never import this from browser code.
 */

export type PaddleEnv = "sandbox" | "live";

const PADDLE_API = "https://connector-gateway.lovable.dev/paddle/v1";

export class PaddleNotConfiguredError extends Error {
  constructor() {
    super("Payments are not configured for this project yet.");
    this.name = "PaddleNotConfiguredError";
  }
}

/** Which managed environment to talk to: live when live keys exist in production. */
export function currentPaddleEnv(): PaddleEnv {
  return process.env["NODE_ENV"] === "production" && process.env["PADDLE_LIVE_API_KEY"] ? "live" : "sandbox";
}

function connectionApiKey(env: PaddleEnv = currentPaddleEnv()): string {
  const key = env === "live" ? process.env["PADDLE_LIVE_API_KEY"] : process.env["PADDLE_SANDBOX_API_KEY"];
  if (!key) throw new PaddleNotConfiguredError();
  return key;
}

export function isPaddleConfigured(): boolean {
  return Boolean(process.env["PADDLE_SANDBOX_API_KEY"] || process.env["PADDLE_LIVE_API_KEY"]);
}

export async function gatewayFetch<T = any>(
  env: PaddleEnv,
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    body?: Record<string, unknown>;
    idempotencyKey?: string;
  } = {},
): Promise<T> {
  const apiKey = connectionApiKey(env);
  const lovableApiKey = process.env["LOVABLE_API_KEY"];
  if (!lovableApiKey) throw new PaddleNotConfiguredError();

  const { method = "GET", body, idempotencyKey } = options;
  const url = `${PADDLE_API}${path}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${lovableApiKey}`,
    "X-Connection-Api-Key": apiKey,
  };
  if (idempotencyKey) headers["Idempotency-Key"] = idempotencyKey;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
      signal: controller.signal,
    });
  } catch (err: any) {
    if (err?.name === "AbortError") throw new Error(`Paddle request timed out (15s): ${path}`);
    throw new Error(`Paddle request failed: ${err?.message ?? "network error"}`);
  } finally {
    clearTimeout(timeout);
  }

  const json = (await res.json()) as any;
  if (!res.ok) {
    const detail = json?.error?.detail ?? json?.message ?? `Paddle request failed (${res.status})`;
    throw new Error(detail);
  }
  return json as T;
}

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

export enum EventName {
  SubscriptionCreated = "subscription.created",
  SubscriptionUpdated = "subscription.updated",
  SubscriptionCanceled = "subscription.canceled",
  TransactionCompleted = "transaction.completed",
  TransactionPaymentFailed = "transaction.payment_failed",
}

/**
 * Verifies a Paddle webhook signature.
 * Header format: `Paddle-Signature: ts=<timestamp>,h1=<hex>`
 */
export async function verifyWebhook(
  rawBody: string,
  signatureHeader: string | null,
  env: PaddleEnv = currentPaddleEnv(),
): Promise<any> {
  const secret =
    env === "live" ? process.env["PAYMENTS_LIVE_WEBHOOK_SECRET"] : process.env["PAYMENTS_SANDBOX_WEBHOOK_SECRET"];
  if (!secret) throw new Error("Missing payments webhook signing secret");
  if (!signatureHeader) throw new Error("Missing Paddle-Signature header");

  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const idx = p.indexOf("=");
      return [p.slice(0, idx).trim(), p.slice(idx + 1).trim()];
    }),
  ) as Record<string, string>;

  const timestamp = parts["ts"];
  const provided = parts["h1"];
  if (!timestamp || !provided) throw new Error("Malformed Paddle-Signature header");

  const age = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(age) || age > WEBHOOK_TOLERANCE_SECONDS) throw new Error("Paddle signature timestamp outside tolerance");

  const expected = await hmacSha256Hex(secret, `${timestamp}:${rawBody}`);
  if (!safeEqualHex(expected, provided)) throw new Error("Invalid Paddle signature");

  return JSON.parse(rawBody);
}
