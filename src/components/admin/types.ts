import type { AdminPermissions, AdminRole } from "@/lib/admin/roles";

export type AdminActorView = { id: string; name: string; email: string; role: AdminRole };

export type AdminPageProps<T> = {
  initial: T | null;
  error: string | null;
  actor: AdminActorView;
  permissions: AdminPermissions;
};
