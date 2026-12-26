import { database } from "@/lib/booking/db";

/** The parts of an admin actor an audit entry records. Kept separate from auth.ts so CLI scripts can audit without importing Next.js server modules. */
export type AuditActor = {
  id: string;
  email: string;
};

export async function audit(
  actor: AuditActor | null,
  action: string,
  target?: string | null,
  before?: unknown,
  after?: unknown,
) {
  await database().adminAuditLog.create({
    data: {
      actorId: actor?.id ?? null,
      actorEmail: actor?.email ?? null,
      action,
      target: target ?? null,
      before: before === undefined ? undefined : JSON.parse(JSON.stringify(before)),
      after: after === undefined ? undefined : JSON.parse(JSON.stringify(after)),
    },
  });
}
