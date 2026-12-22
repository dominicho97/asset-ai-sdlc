import { getSessionState, refreshRejectedToken } from "../auth/session";

function canRetry(userId: string, token: string) {
  const current = getSessionState().session;
  return current?.user.id === userId && current.access_token === token;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields: Record<string, string> = {},
    public dependencies: {
      resource: string;
      id: string;
      name: string;
      anchor?: string;
      record_id?: string;
    }[] = [],
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    const original = getSessionState().session;
    const request = (bearer?: string) =>
      fetch(`/api${path}`, {
        method,
        headers: {
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: signal
          ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
          : AbortSignal.timeout(15000),
      });
    response = await request(original?.access_token);
    if (response.status === 401 && original) {
      const refreshed = await refreshRejectedToken(original);
      if (refreshed && canRetry(original.user.id, refreshed)) {
        response = await request(refreshed);
      }
    }
  } catch {
    throw new ApiError(
      0,
      "The API is unavailable. Your changes may not have been saved. Refresh to check before retrying.",
    );
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      data.error?.message || "The request could not be completed.",
      data.error?.fields,
      data.error?.dependencies,
    );
  }
  return response.status === 204 ? (undefined as T) : response.json();
}
