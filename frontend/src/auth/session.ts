import {
  createClient,
  type Session,
  type SupabaseClient,
} from "@supabase/supabase-js";

type Snapshot = { loading: boolean; session: Session | null; error: string };
let snapshot: Snapshot = { loading: true, session: null, error: "" };
let client: SupabaseClient | undefined;
let initializing: Promise<void> | undefined;
const listeners = new Set<() => void>();

function publish(session: Session | null, error = "") {
  snapshot = { loading: false, session, error };
  listeners.forEach((listener) => listener());
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSessionState = () => snapshot;

export function initializeSession() {
  initializing ??= (async () => {
    try {
      const response = await fetch("/auth/config", {
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("Auth configuration unavailable");
      const { url, publishableKey } = await response.json();
      client = createClient(
        new URL(url, window.location.origin).href,
        publishableKey,
        {
          auth: { storageKey: "accountable-auth", detectSessionInUrl: false },
        },
      );
      client.auth.onAuthStateChange((_event, session) => publish(session));
    } catch {
      publish(null, "Sign-in is unavailable. Refresh to try again.");
    }
  })();
  return initializing;
}

export async function signIn(email: string, password: string) {
  if (!client) return "Sign-in is unavailable. Refresh to try again.";
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (!error) return "";
  return error.status === 400 || error.status === 401
    ? "Email or password is incorrect."
    : "Sign-in is unavailable. Try again.";
}

export async function signOut() {
  const { error } = (await client?.auth.signOut({ scope: "local" })) ?? {};
  if (error) return "Could not sign out. Try again.";
  publish(null);
  return "";
}

export async function refreshRejectedToken(original: Session) {
  const isOriginal = () =>
    snapshot.session?.user.id === original.user.id &&
    snapshot.session.access_token === original.access_token;
  if (!isOriginal() || !client) return undefined;

  const { data, error } = await client.auth.refreshSession();
  if (error) {
    // Let the SDK manage shared storage. Signing out here could revoke another tab's session.
    if (isOriginal()) publish(null);
    return undefined;
  }
  return data.session?.user.id === original.user.id
    ? data.session.access_token
    : undefined;
}
