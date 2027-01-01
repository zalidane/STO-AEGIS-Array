import { describe, expect, it } from "vitest";
import { DISCLAIMER } from "@/logic/attribution";
import { DISCORD_URL, GITHUB_URL } from "@/logic/about";
import { COLLECTION_SHARE_VISIBILITY_NOTE } from "@/logic/collection/collectionShareCopy";
import {
  LEGAL_UPDATED_LABEL,
  PRIVACY_SECTIONS,
  PRIVACY_TITLE,
  TERMS_SECTIONS,
  TERMS_TITLE,
} from "@/logic/legal";

function textOf(sections: { paragraphs: string[] }[]): string {
  return sections.map((section) => section.paragraphs.join(" ")).join(" ");
}

describe("privacy policy", () => {
  const text = textOf(PRIVACY_SECTIONS);

  it("describes only the data this version of the site stores", () => {
    expect(PRIVACY_TITLE).toBe("Privacy Policy");
    expect(LEGAL_UPDATED_LABEL).toBe("January 1, 2027");
    expect(text).toMatch(/saved builds/);
    expect(text).toContain(LEGAL_UPDATED_LABEL);
    expect(text).toMatch(/Discord/);
    expect(text).toMatch(/Google/);
    expect(text).toMatch(/identify/);
    expect(text).toMatch(/openid and profile/);
    expect(text).toMatch(/Email is not requested and is not stored/);
    expect(text).toMatch(/httpOnly/);
    expect(text).toMatch(/Secure/);
    expect(text).toMatch(/SameSite is Lax/);
    expect(text).toMatch(/SHA-256/);
    expect(text).toMatch(/aegis_session/);
    expect(text).toMatch(/local storage/);
    expect(text).toMatch(/STO game accounts/);
    expect(text).toMatch(/captains/);
    expect(text).toMatch(/loadouts/);
    expect(text).toMatch(/combat-parse summary/);
    expect(text).toMatch(/raw combat log file is not stored/);
    expect(text).toMatch(/Railway/);
    expect(text).toMatch(/Postgres/);
    expect(text).toMatch(/Cloudflare R2/);
    expect(text).toMatch(/does not include advertising/);
    expect(text).toMatch(/third-party analytics/);
    expect(text).toMatch(/does not sell personal data/);
    expect(text).toMatch(/Delete sign-in/);
    expect(text).toMatch(/already linked to a different site user/);
    expect(text).toMatch(/neither collection is changed/);
    expect(text).toMatch(/unlink one sign-in/i);
    expect(text).toMatch(/share link/);
    expect(text).toMatch(/view-only share link/);
    expect(text).toMatch(/does not include the site user id/);
    expect(text).toContain(COLLECTION_SHARE_VISIBILITY_NOTE);
    expect(text).toMatch(/collection share row/);
    expect(text).toContain(DISCORD_URL);
    expect(text).toContain(GITHUB_URL);
    expect(text).not.toMatch(/privacy contact email/);
    expect(text).not.toMatch(/dedicated email/i);
    expect(text).not.toMatch(/user account/i);
    const last = PRIVACY_SECTIONS[PRIVACY_SECTIONS.length - 1];
    expect(last?.links.map((link) => link.href)).toContain("/terms");
  });
});

describe("terms of service", () => {
  const text = textOf(TERMS_SECTIONS);

  it("matches the existing unofficial-fan wording and points at privacy and attributions", () => {
    expect(TERMS_TITLE).toBe("Terms of Service");
    expect(text).toContain(DISCLAIMER);
    expect(text).toMatch(/as-is/);
    expect(text).toMatch(/do not have to sign in/i);
    expect(text).toMatch(/does not combine two site users/);
    expect(text).toMatch(/view-only collection link/);
    expect(text).toMatch(/backups/i);
    expect(text).toMatch(/Do not abuse the service/);
    expect(text).toMatch(/discontinue/);
    expect(TERMS_SECTIONS.flatMap((section) => section.links.map((link) => link.href))).toEqual(
      expect.arrayContaining(["/attributions", "/privacy", "/collection"]),
    );
    expect(text).not.toMatch(/user account/i);
  });
});
