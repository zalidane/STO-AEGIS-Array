import { randomBytes } from "node:crypto";

export function generateCsrfToken(random: () => Buffer = () => randomBytes(32)): string {
  return random().toString("base64url");
}

export function isCsrfToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}
