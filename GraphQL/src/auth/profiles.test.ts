import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { profileFromDiscordUser, profileFromGoogleClaims } from "./profiles.js";

describe("provider profiles", () => {
  it("reads Discord id and display name and ignores email", () => {
    const profile = profileFromDiscordUser({
      id: "123456789012345678",
      username: "fallback",
      global_name: "Captain",
      email: "captain@example.com",
    });
    assert.deepEqual(profile, {
      providerUserId: "123456789012345678",
      displayName: "Captain",
    });
    assert.equal(JSON.stringify(profile).includes("example.com"), false);
  });

  it("falls back to the Discord username and rejects an email-shaped id", () => {
    assert.equal(
      profileFromDiscordUser({ id: "42", username: "kirk" })?.displayName,
      "kirk",
    );
    assert.equal(profileFromDiscordUser({ id: "kirk@example.com", username: "kirk" }), null);
  });

  it("reads Google sub and name and ignores email claims", () => {
    const profile = profileFromGoogleClaims({
      sub: "google-sub-1",
      name: "Ada\u0000 Lovelace",
      email: "ada@example.com",
      email_verified: true,
    });
    assert.deepEqual(profile, {
      providerUserId: "google-sub-1",
      displayName: "Ada Lovelace",
    });
    assert.equal(profileFromGoogleClaims({ sub: "not an id", name: "Ada" }), null);
  });
});
