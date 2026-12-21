import { beforeEach, expect, it, vi } from "vitest";
import type { Session } from "@supabase/supabase-js";

const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  refreshSession: vi.fn(),
}));
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ auth }) }));

const session = {
  access_token: "fixture-alex",
  user: { id: "alex" },
} as Session;

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ url: "/auth/test", publishableKey: "fixture" }),
    }),
  );
});

it("restores a session and clears it after signing out", async () => {
  auth.onAuthStateChange.mockImplementation((callback) =>
    callback("INITIAL_SESSION", session),
  );
  auth.signOut.mockResolvedValue({ error: null });
  const service = await import("./session");
  const listener = vi.fn();
  const unsubscribe = service.subscribe(listener);
  expect(service.getSessionState().loading).toBe(true);
  await service.initializeSession();
  expect(service.accessToken()).toBe("fixture-alex");
  await expect(service.signOut()).resolves.toBe("");
  expect(service.getSessionState().session).toBeNull();
  expect(listener).toHaveBeenCalledTimes(2);
  unsubscribe();
});

it("clears an expired session when refresh fails", async () => {
  auth.onAuthStateChange.mockImplementation((callback) =>
    callback("INITIAL_SESSION", session),
  );
  auth.refreshSession.mockResolvedValue({
    data: { session: null },
    error: new Error(),
  });
  auth.signOut.mockResolvedValue({ error: null });
  const service = await import("./session");
  await service.initializeSession();
  await expect(
    service.refreshRejectedToken("old-token"),
  ).resolves.toBeUndefined();
  await expect(
    service.refreshRejectedToken("fixture-alex"),
  ).resolves.toBeUndefined();
  expect(service.getSessionState().session).toBeNull();
});

it("reports bad credentials and unavailable configuration", async () => {
  auth.signInWithPassword.mockResolvedValue({ error: { status: 400 } });
  const service = await import("./session");
  await service.initializeSession();
  await expect(service.signIn("alex@example.test", "wrong")).resolves.toMatch(
    /incorrect/,
  );

  vi.resetModules();
  vi.mocked(fetch).mockRejectedValue(new Error());
  const unavailable = await import("./session");
  await unavailable.initializeSession();
  expect(unavailable.getSessionState().error).toMatch(/unavailable/);
});
