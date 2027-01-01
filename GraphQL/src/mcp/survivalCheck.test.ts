import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { survivalWarnings } from "./survivalCheck.js";

describe("survival check", () => {
  it("warns when bridge officer abilities were not provided", () => {
    assert.deepEqual(survivalWarnings([], false), ["survivability-unchecked"]);
  });

  it("warns when no known heal or resist ability is seated", () => {
    assert.deepEqual(survivalWarnings(["Gravity Well", "Tyken's Rift"], true), ["no-self-heals"]);
  });

  it("warns when only one survival ability is seated", () => {
    assert.deepEqual(survivalWarnings(["Hazard Emitters", "Gravity Well"], true), [
      "thin-survival-kit",
    ]);
  });

  it("accepts two known survival abilities", () => {
    assert.deepEqual(
      survivalWarnings(["Hazard Emitters", "Science Team", "Gravity Well"], true),
      [],
    );
  });
});
