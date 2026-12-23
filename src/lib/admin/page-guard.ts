import "server-only";
import { redirect } from "next/navigation";
import { currentActor, type AdminActor } from "./auth";
import { canAny, type Permission } from "./roles";

/** Resolve the signed-in admin for a page and enforce a permission, if given. */
export async function pageActor(permission?: Permission | Permission[]): Promise<AdminActor> {
  const actor = await currentActor();
  if (!actor) redirect("/admin/login/");
  const wanted = permission === undefined ? [] : Array.isArray(permission) ? permission : [permission];
  if (wanted.length && !canAny(actor.role, wanted)) redirect("/admin/?denied=1");
  return actor;
}

export function publicError(error: unknown) {
  if (error && typeof error === "object" && "message" in error && typeof (error as { message: unknown }).message === "string") {
    return (error as { message: string }).message;
  }
  return "The admin service is temporarily unavailable.";
}

export async function loadPage<T>(permission: Permission | Permission[] | undefined, loader: (actor: AdminActor) => Promise<T>) {
  const actor = await pageActor(permission);
  try {
    return { actor, data: await loader(actor), error: null as string | null };
  } catch (error) {
    console.error("Admin page load failed", error instanceof Error ? error.name : "unknown error");
    return { actor, data: null, error: publicError(error) };
  }
}
