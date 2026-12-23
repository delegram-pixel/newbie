-- Participant self-service: cancellations reopen slots and reschedules move
-- a single live booking. Only active bookings (cancelledAt IS NULL) keep the
-- one-person-per-slot and one-booking-per-email guarantees.

ALTER TABLE "InterviewBooking" ADD COLUMN "cancelledAt" timestamptz(3);
ALTER TABLE "InterviewBooking" ADD COLUMN "updatedAt" timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "BookingEvent" ADD COLUMN "opensAt" timestamptz(3);

ALTER TABLE "InterviewBooking" DROP CONSTRAINT "InterviewBooking_eventId_slotNumber_key";
ALTER TABLE "InterviewBooking" DROP CONSTRAINT "InterviewBooking_eventId_email_key";

CREATE UNIQUE INDEX "InterviewBooking_eventId_slotNumber_active_key"
  ON "InterviewBooking" ("eventId", "slotNumber") WHERE "cancelledAt" IS NULL;
CREATE UNIQUE INDEX "InterviewBooking_eventId_email_active_key"
  ON "InterviewBooking" ("eventId", "email") WHERE "cancelledAt" IS NULL;
CREATE INDEX "InterviewBooking_eventId_slotNumber_idx" ON "InterviewBooking" ("eventId", "slotNumber");
CREATE INDEX "InterviewBooking_eventId_email_idx" ON "InterviewBooking" ("eventId", "email");

CREATE TABLE "BookingNotice" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "reference" text NOT NULL REFERENCES "InterviewBooking"("reference"),
  "kind" text NOT NULL,
  "slotNumber" integer,
  "providerId" text UNIQUE,
  "attempts" integer NOT NULL DEFAULT 0,
  "firstAttemptAt" timestamptz(3),
  "nextAttemptAt" timestamptz(3) DEFAULT CURRENT_TIMESTAMP,
  "lease" uuid
);
CREATE INDEX "BookingNotice_nextAttemptAt_idx" ON "BookingNotice" ("nextAttemptAt");
