-- Remove the unused two-factor authentication columns from admin accounts.
ALTER TABLE "AdminUser"
  DROP COLUMN IF EXISTS "totpSecret",
  DROP COLUMN IF EXISTS "totpConfirmedAt";
