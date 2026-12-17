import { createHmac, timingSafeEqual } from "node:crypto";

export function sign(...parts: string[]) {
  const secret = process.env.BOOKING_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configure a booking secret of at least 32 characters");
  return createHmac("sha256", secret).update(JSON.stringify(parts)).digest("hex");
}

export function equalSignature(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
