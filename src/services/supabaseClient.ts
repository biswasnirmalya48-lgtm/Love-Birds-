import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client.
 *
 * Auth is Clerk only: every request sends a Clerk session token, and Supabase
 * checks it through the "Clerk" third-party auth provider. Row level security
 * policies use the token `sub` claim (the Clerk user id).
 */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

type ClerkLike = {
  session?: { getToken: (opts?: { template?: string }) => Promise<string | null> } | null;
};

function clerkClient(): ClerkLike | undefined {
  return (window as unknown as { Clerk?: ClerkLike }).Clerk;
}

async function getAccessToken(): Promise<string | null> {
  const clerk = clerkClient();
  const session = clerk?.session;
  if (!session) return null;
  try {
    // Token from the "supabase" template carries role=authenticated for RLS.
    const templated = await session.getToken({ template: 'supabase' });
    if (templated) return templated;
  } catch {
    // template missing: fall back to the default session token
  }
  try {
    return await session.getToken();
  } catch {
    return null;
  }
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key',
  {
    accessToken: getAccessToken,
    auth: { persistSession: false, autoRefreshToken: false },
  }
);

/** Give the realtime socket the same Clerk token as the REST calls. */
export async function ensureRealtimeAuth(): Promise<void> {
  const token = await getAccessToken();
  if (token) supabase.realtime.setAuth(token);
}
