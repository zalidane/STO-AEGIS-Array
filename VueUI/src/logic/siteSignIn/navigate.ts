import { authorizationNavigationTarget } from "./client";

export function goToAuthorizationUrl(url: string): void {
  const target = authorizationNavigationTarget(url);
  if (!target) return;
  window.location.assign(target);
}
