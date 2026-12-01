import { ROUTES } from "@/config/routes";

export function safeRedirect(target: string | null | undefined, fallback: string = ROUTES.dashboard) {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return fallback;
  return target;
}
