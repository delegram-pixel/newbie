import { PrismaClient, type Prisma } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const runtime = globalThis as typeof globalThis & { interviewDatabase?: PrismaClient };

export function database() {
  if (!process.env.DATABASE_URL) throw new Error("Booking database is not configured");
  return runtime.interviewDatabase ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 12, connectionTimeoutMillis: 10_000 }),
    transactionOptions: { maxWait: 30_000, timeout: 10_000 },
  });
}

export type Transaction = Prisma.TransactionClient;

export async function databaseTime(tx: Transaction) {
  const [row] = await tx.$queryRaw<{ now: Date }[]>`SELECT clock_timestamp() AS now`;
  return row.now;
}

export class BookingError extends Error {
  constructor(readonly code: string, message: string, readonly status = 400) {
    super(message);
  }
}

export function lostHold() {
  return new BookingError("hold_lost", "Your hold has ended. Choose another time to use the details you entered.", 409);
}
