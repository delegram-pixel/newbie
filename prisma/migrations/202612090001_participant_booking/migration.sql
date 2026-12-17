CREATE TABLE "BookingEvent" (
  "id" text PRIMARY KEY,
  "startsAt" timestamptz(3),
  "timeZone" text,
  "format" text,
  "timingRules" text,
  "openedAt" timestamptz(3),
  CHECK ("openedAt" IS NULL OR ("startsAt" IS NOT NULL AND
    length(trim(coalesce("timeZone", ''))) > 0 AND length(trim(coalesce("format", ''))) > 0 AND
    length(trim(coalesce("timingRules", ''))) > 0))
);
CREATE TABLE "InterviewSlot" (
  "eventId" text NOT NULL REFERENCES "BookingEvent"("id"),
  "number" integer NOT NULL CHECK ("number" BETWEEN 1 AND 200),
  PRIMARY KEY ("eventId", "number")
);
CREATE TABLE "SlotHold" (
  "id" uuid PRIMARY KEY,
  "eventId" text NOT NULL,
  "slotNumber" integer NOT NULL,
  "sessionKey" text NOT NULL UNIQUE,
  "expiresAt" timestamptz(3) NOT NULL,
  "draft" jsonb,
  "codeHash" text,
  "codeSentAt" timestamptz(3),
  "guesses" integer NOT NULL DEFAULT 0,
  UNIQUE ("eventId","slotNumber"),
  FOREIGN KEY ("eventId","slotNumber") REFERENCES "InterviewSlot"("eventId","number")
);
CREATE TABLE "InterviewBooking" (
  "reference" text PRIMARY KEY,
  "eventId" text NOT NULL,
  "slotNumber" integer NOT NULL,
  "holdId" uuid NOT NULL UNIQUE,
  "sessionKey" text NOT NULL,
  "email" text NOT NULL CHECK ("email" = lower(trim("email"))),
  "name" text NOT NULL,
  "phone" text,
  "topic" text NOT NULL,
  "profile" jsonb NOT NULL,
  "bookedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attendanceConfirmedAt" timestamptz(3),
  UNIQUE ("eventId","slotNumber"),
  UNIQUE ("eventId","email"),
  FOREIGN KEY ("eventId","slotNumber") REFERENCES "InterviewSlot"("eventId","number")
);
CREATE INDEX "InterviewBooking_sessionKey_idx" ON "InterviewBooking" ("sessionKey");
CREATE TABLE "BookingConsent" (
  "reference" text NOT NULL REFERENCES "InterviewBooking"("reference"),
  "kind" text NOT NULL,
  "version" text NOT NULL,
  "wording" text NOT NULL,
  "acceptedAt" timestamptz(3) NOT NULL,
  PRIMARY KEY ("reference","kind")
);
CREATE TABLE "ConfirmationEmail" (
  "reference" text PRIMARY KEY REFERENCES "InterviewBooking"("reference"),
  "providerId" text UNIQUE,
  "attempts" integer NOT NULL DEFAULT 0,
  "firstAttemptAt" timestamptz(3),
  "nextAttemptAt" timestamptz(3) DEFAULT CURRENT_TIMESTAMP,
  "lease" uuid
);
CREATE INDEX "ConfirmationEmail_nextAttemptAt_idx" ON "ConfirmationEmail" ("nextAttemptAt");
CREATE TABLE "MailReceipt" (
  "id" text PRIMARY KEY,
  "providerId" text NOT NULL,
  "type" text NOT NULL,
  "occurredAt" timestamptz(3) NOT NULL
);
CREATE INDEX "MailReceipt_providerId_idx" ON "MailReceipt" ("providerId");
CREATE TABLE "EmailCodeLimit" (
  "key" text PRIMARY KEY,
  "windowStart" timestamptz(3) NOT NULL,
  "sends" integer NOT NULL
);

INSERT INTO "BookingEvent" ("id") VALUES ('official-world-record-attempt');
INSERT INTO "InterviewSlot" ("eventId","number")
SELECT 'official-world-record-attempt', n FROM generate_series(1, 200) n;

-- Slot n always starts (n-1)*7 minutes from the confirmed instant. The rows
-- have no calendar date until the organiser explicitly opens registration.
CREATE FUNCTION protect_booking_schedule() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'INSERT' AND OLD."openedAt" IS NOT NULL THEN
    RAISE EXCEPTION 'Registration has opened and this schedule is locked';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  IF NEW."openedAt" IS NOT NULL AND (
    NOT EXISTS (SELECT FROM pg_timezone_names WHERE name = NEW."timeZone") OR
    (SELECT count(*) FROM "InterviewSlot" WHERE "eventId" = NEW.id) <> 200
  ) THEN RAISE EXCEPTION 'Confirm the time zone and all 200 slots before opening'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lock_booking_schedule BEFORE INSERT OR UPDATE OR DELETE ON "BookingEvent"
FOR EACH ROW EXECUTE FUNCTION protect_booking_schedule();
CREATE FUNCTION protect_interview_slots() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- Serialize slot edits with opening the event and counting its 200 slots.
  PERFORM id FROM "BookingEvent" WHERE
    id IN (CASE WHEN TG_OP <> 'INSERT' THEN OLD."eventId" END,
           CASE WHEN TG_OP <> 'DELETE' THEN NEW."eventId" END)
    ORDER BY id FOR UPDATE;
  IF EXISTS (SELECT FROM "BookingEvent" WHERE "openedAt" IS NOT NULL AND
    id IN (CASE WHEN TG_OP <> 'INSERT' THEN OLD."eventId" END,
           CASE WHEN TG_OP <> 'DELETE' THEN NEW."eventId" END)) THEN
    RAISE EXCEPTION 'Registration has opened and the interview slots are locked';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lock_interview_slots BEFORE INSERT OR UPDATE OR DELETE ON "InterviewSlot"
FOR EACH ROW EXECUTE FUNCTION protect_interview_slots();
