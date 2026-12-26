export class RequestError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}

export async function bookingRequest<T>(path: string, body?: unknown): Promise<T> {
  let result: Response;
  try {
    result = await fetch("/api/booking/" + path, {
      cache: "no-store",
      ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new RequestError("network", "We could not reach the booking service. Check your connection and try again.");
  }
  let data: { code?: string; message?: string };
  try {
    data = await result.json();
  } catch {
    throw new RequestError("invalid_response", "Something went wrong. Please try again.");
  }
  if (!result.ok) throw new RequestError(data.code || "error", data.message || "Something went wrong. Please try again.");
  return data as unknown as T;
}
