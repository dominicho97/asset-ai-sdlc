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
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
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
