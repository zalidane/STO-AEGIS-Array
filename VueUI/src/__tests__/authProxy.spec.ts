import { describe, expect, it } from "vitest";
import { authProxyOptions, graphqlServiceOrigin } from "../../server/authProxy";

describe("auth proxy", () => {
  it("targets the GraphQL origin and rewrites the Host header", () => {
    expect(graphqlServiceOrigin({})).toBe("http://127.0.0.1:4000");
    expect(
      graphqlServiceOrigin({
        VITE_GRAPHQL_URL: "https://sto-aegis-array-production.up.railway.app/graphql",
      }),
    ).toBe("https://sto-aegis-array-production.up.railway.app");
    expect(graphqlServiceOrigin({ VITE_GRAPHQL_URL: "not a url" })).toBe(
      "http://127.0.0.1:4000",
    );
    expect(authProxyOptions({}).changeOrigin).toBe(true);
  });

  it("reuses the GraphQL origin for the MCP proxy target", () => {
    expect(authProxyOptions({ VITE_GRAPHQL_URL: "https://example.test/graphql" }).target).toBe(
      "https://example.test",
    );
  });
});