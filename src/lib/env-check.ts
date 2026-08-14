/**
 * Detects a build that was compiled with placeholder / missing Supabase env vars.
 *
 * `VITE_*` values are inlined at build time, so a host configured with the
 * example values from `.env.example` produces an app that silently redirects
 * auth to a non-existent host (DNS_PROBE_FINISHED_NXDOMAIN). Surfacing this in
 * the UI is far cheaper to debug than a dead redirect.
 */
const PLACEHOLDER_HOST_FRAGMENTS = ["your-project", "your-anon-key", "example.supabase.co"];

export type SupabaseEnvStatus = { ok: true } | { ok: false; reason: string };

const CONNECTION_ERROR =
  "This deployment's backend URL and publishable key do not match. Set all four backend environment variables from the same project, then redeploy with the build cache disabled.";

export function checkSupabaseEnv(): SupabaseEnvStatus {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

  if (!url || !key) {
    return {
      ok: false,
      reason:
        "Backend credentials are missing from this build. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY on your host, then redeploy with the build cache disabled.",
    };
  }

  const haystack = `${url} ${key}`.toLowerCase();
  if (PLACEHOLDER_HOST_FRAGMENTS.some((fragment) => haystack.includes(fragment))) {
    return {
      ok: false,
      reason:
        "This build was compiled with placeholder backend credentials. Replace the example values of VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY on your host, then redeploy with the build cache disabled.",
    };
  }

  return { ok: true };
}

/**
 * Verifies the compiled browser credentials against the public Auth settings
 * endpoint. This catches a valid-looking URL paired with a key from a different
 * project, which cannot be detected from the opaque publishable key itself.
 */
export async function verifySupabaseEnv(): Promise<SupabaseEnvStatus> {
  const staticStatus = checkSupabaseEnv();
  if (!staticStatus.ok) return staticStatus;

  const url = import.meta.env.VITE_SUPABASE_URL as string;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: key },
    });

    if (response.ok) return { ok: true };

    if (response.status === 401 || response.status === 403) {
      return { ok: false, reason: CONNECTION_ERROR };
    }

    return {
      ok: false,
      reason: `The authentication backend is unavailable (status ${response.status}). Check the deployment environment and try again.`,
    };
  } catch {
    return {
      ok: false,
      reason:
        "The authentication backend could not be reached. Check the deployment's backend URL and network access, then try again.",
    };
  }
}
