import { randomBytes } from "node:crypto";

/** Same alphabet as Build.publicCode: no 0/O/1/l/I. */
const PUBLIC_CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

/**
 * Collection shares expose a full inventory, so the code is longer than a
 * build's 8-character publicCode. 12 characters from a 31-symbol alphabet is
 * about 59 bits, which is not enumerable in practice when lookups are also
 * rate-limited.
 */
export const COLLECTION_SHARE_CODE_LENGTH = 12;

const CODE_PATTERN = new RegExp(
  `^[${PUBLIC_CODE_ALPHABET}]{${COLLECTION_SHARE_CODE_LENGTH}}$`,
);

export function generateCollectionShareCode(
  random: () => Uint8Array = () => randomBytes(COLLECTION_SHARE_CODE_LENGTH),
): string {
  const bytes = random();
  let code = "";
  for (let i = 0; i < COLLECTION_SHARE_CODE_LENGTH; i += 1) {
    const byte = bytes[i] ?? 0;
    code += PUBLIC_CODE_ALPHABET[byte % PUBLIC_CODE_ALPHABET.length];
  }
  return code;
}

export function isCollectionShareCode(value: string): boolean {
  return CODE_PATTERN.test(value);
}

export function collectionShareUrlPath(code: string): string {
  return `/c/${code}`;
}
