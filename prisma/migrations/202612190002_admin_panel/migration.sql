-- Admin panel: staff accounts with 2FA, roles and audit trail; live interview
-- timestamps for record evidence; slot blocks; standalone booking messages;
-- and optional manual participant fields.

ALTER TABLE "InterviewBooking"
  ADD COLUMN "checkedInAt" timestamptz(3),
  ADD COLUMN "actualStartAt" timestamptz(3),
  ADD COLUMN "actualEndAt" timestamptz(3),
  ADD COLUMN "noShowAt" timestamptz(3),
  ADD COLUMN "notes" text,
  ADD COLUMN "tags" text[] NOT NULL DEFAULT '{}',
  ADD COLUMN "source" text NOT NULL DEFAULT 'online';

ALTER TABLE "BookingEvent" ADD COLUMN "closesAt" timestamptz(3);

CREATE TABLE "SlotBlock" (
  "eventId" text NOT NULL,
  "slotNumber" integer NOT NULL,
  "reason" text NOT NULL,
  "note" text,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdBy" text,
  PRIMARY KEY ("eventId", "slotNumber"),
  FOREIGN KEY ("eventId", "slotNumber") REFERENCES "InterviewSlot"("eventId", "number")
);

CREATE TABLE "BlockedEmail" (
  "email" text PRIMARY KEY CHECK ("email" = lower(trim("email"))),
  "reason" text,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdBy" text
);

CREATE TABLE "AdminUser" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE CHECK ("email" = lower(trim("email"))),
  "role" text NOT NULL CHECK ("role" IN ('super_admin', 'admin', 'host', 'witness')),
  "passwordHash" text NOT NULL,
  "totpSecret" text,
  "totpConfirmedAt" timestamptz(3),
  "disabledAt" timestamptz(3),
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "AdminSession" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "tokenHash" text NOT NULL UNIQUE,
  "userId" uuid NOT NULL REFERENCES "AdminUser"("id") ON DELETE CASCADE,
  "expiresAt" timestamptz(3) NOT NULL,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AdminSession_userId_idx" ON "AdminSession" ("userId");

CREATE TABLE "AdminAuditLog" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "actorId" uuid REFERENCES "AdminUser"("id") ON DELETE SET NULL,
  "actorEmail" text,
  "action" text NOT NULL,
  "target" text,
  "before" jsonb,
  "after" jsonb,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog" ("createdAt");

CREATE TABLE "EvidenceEvent" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "eventId" text NOT NULL,
  "slotNumber" integer NOT NULL,
  "reference" text,
  "type" text NOT NULL,
  "actorId" uuid,
  "actorEmail" text NOT NULL,
  "payload" jsonb NOT NULL DEFAULT '{}',
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "EvidenceEvent_eventId_slotNumber_idx" ON "EvidenceEvent" ("eventId", "slotNumber");
CREATE INDEX "EvidenceEvent_reference_idx" ON "EvidenceEvent" ("reference");

CREATE TABLE "OutboxMessage" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "dedupeKey" text UNIQUE,
  "reference" text,
  "email" text NOT NULL,
  "kind" text NOT NULL,
  "subject" text NOT NULL,
  "text" text NOT NULL,
  "html" text NOT NULL,
  "providerId" text UNIQUE,
  "attempts" integer NOT NULL DEFAULT 0,
  "firstAttemptAt" timestamptz(3),
  "nextAttemptAt" timestamptz(3) DEFAULT CURRENT_TIMESTAMP,
  "lease" uuid,
  "createdAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" timestamptz(3),
  "actorId" uuid
);
CREATE INDEX "OutboxMessage_nextAttemptAt_idx" ON "OutboxMessage" ("nextAttemptAt");
CREATE INDEX "OutboxMessage_reference_idx" ON "OutboxMessage" ("reference");

-- Evidence records are append-only: corrections are new amendments, never edits.
CREATE FUNCTION protect_evidence_events() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Evidence records are immutable; append an amendment instead';
END $$;
CREATE TRIGGER immutable_evidence_events BEFORE UPDATE OR DELETE ON "EvidenceEvent"
FOR EACH ROW EXECUTE FUNCTION protect_evidence_events();
