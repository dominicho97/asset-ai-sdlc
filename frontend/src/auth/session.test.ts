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
  expect(service.getSessionState().session?.access_token).toBe("fixture-alex");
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
  const service = await import("./session");
  await service.initializeSession();
  await expect(
    service.refreshRejectedToken({ ...session, access_token: "old-token" }),
  ).resolves.toBeUndefined();
  await expect(service.refreshRejectedToken(session)).resolves.toBeUndefined();
  expect(service.getSessionState().session).toBeNull();
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("does not replay a rejected write with another tab's session", async () => {
  auth.onAuthStateChange.mockImplementation((callback) =>
    callback("INITIAL_SESSION", session),
  );
  const service = await import("./session");
  const { api } = await import("../lib/api");
  await service.initializeSession();
  vi.mocked(fetch)
    .mockClear()
    .mockResolvedValueOnce(Response.json({}, { status: 401 }));
  auth.refreshSession.mockResolvedValue({
    data: {
      session: { ...session, access_token: "fixture-sam", user: { id: "sam" } },
    },
    error: null,
  });

  await expect(
    api("/deals/1", "PATCH", { name: "Updated" }),
  ).rejects.toMatchObject({
    status: 401,
  });
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    "/api/deals/1",
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer fixture-alex",
      }),
    }),
  );
  expect(auth.refreshSession).toHaveBeenCalledOnce();
  expect(auth.signOut).not.toHaveBeenCalled();
});

it("replays a rejected write with the refreshed token for the same current user", async () => {
  auth.onAuthStateChange.mockImplementation((callback) =>
    callback("INITIAL_SESSION", session),
  );
  const service = await import("./session");
  const { api } = await import("../lib/api");
  await service.initializeSession();
  const renewed = { ...session, access_token: "renewed-alex" };
  auth.refreshSession.mockImplementation(async () => {
    auth.onAuthStateChange.mock.calls[0][0]("TOKEN_REFRESHED", renewed);
    return { data: { session: renewed }, error: null };
  });
  vi.mocked(fetch)
    .mockClear()
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json({ id: 1 }));

  await expect(api("/deals/1", "PATCH", { name: "Updated" })).resolves.toEqual({
    id: 1,
  });
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    "/api/deals/1",
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer renewed-alex",
      }),
    }),
  );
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
