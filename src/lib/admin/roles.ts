export const adminRoles = ["super_admin", "admin", "host", "witness"] as const;
export type AdminRole = (typeof adminRoles)[number];

export const roleLabels: Record<AdminRole, string> = {
  super_admin: "Super admin",
  admin: "Admin",
  host: "Host / Floor manager",
  witness: "Witness (read-only)",
};

export type Permission =
  | "view_dashboard"
  | "manage_participants"
  | "manage_schedule"
  | "run_control_room"
  | "send_messages"
  | "export_evidence"
  | "witness_signoff"
  | "manage_users";

const permissions: Record<AdminRole, Permission[]> = {
  super_admin: ["view_dashboard", "manage_participants", "manage_schedule", "run_control_room", "send_messages", "export_evidence", "witness_signoff", "manage_users"],
  admin: ["view_dashboard", "manage_participants", "manage_schedule", "run_control_room", "send_messages", "export_evidence", "witness_signoff"],
  host: ["view_dashboard", "run_control_room", "manage_schedule", "witness_signoff"],
  witness: ["view_dashboard", "export_evidence", "witness_signoff"],
};

export function can(role: AdminRole, permission: Permission) {
  return permissions[role]?.includes(permission) ?? false;
}

export function canAny(role: AdminRole, wanted: Permission[]) {
  return wanted.some(permission => can(role, permission));
}

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === "string" && (adminRoles as readonly string[]).includes(value);
}

export type AdminPermissions = {
  participants: boolean;
  schedule: boolean;
  control: boolean;
  evidence: boolean;
  exportEvidence: boolean;
  witness: boolean;
  messages: boolean;
  settings: boolean;
  users: boolean;
  audit: boolean;
};

export function permissionsFor(role: AdminRole): AdminPermissions {
  return {
    participants: can(role, "manage_participants"),
    schedule: can(role, "manage_schedule"),
    control: can(role, "run_control_room"),
    evidence: canAny(role, ["export_evidence", "witness_signoff"]),
    exportEvidence: can(role, "export_evidence"),
    witness: can(role, "witness_signoff"),
    messages: can(role, "send_messages"),
    settings: can(role, "manage_schedule"),
    users: can(role, "manage_users"),
    audit: can(role, "manage_users"),
  };
}
