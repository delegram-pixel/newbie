export class RequestError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}

export async function bookingRequest<T>(path: string, body?: unknown): Promise<T> {
  const result = await fetch("/api/booking/" + path, {
    cache: "no-store",
    ...(body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const data = await result.json();
  if (!result.ok) throw new RequestError(data.code, data.message || "Something went wrong. Please try again.");
  return data as T;
}
