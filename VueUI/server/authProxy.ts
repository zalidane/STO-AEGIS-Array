/**
 * Browser auth calls stay on the site origin (`/auth/...`).
 * Dev and `vite preview` forward them to the GraphQL service. The session
 * cookie is host-only, so it is stored for aegisarray.com (or localhost)
 * instead of the GraphQL host.
 */
export function graphqlServiceOrigin(env: NodeJS.ProcessEnv): string {
  const raw = env.VITE_GRAPHQL_URL?.trim() || "http://127.0.0.1:4000/graphql";
  try {
    return new URL(raw).origin;
  } catch {
    return "http://127.0.0.1:4000";
  }
}

export function authProxyOptions(env: NodeJS.ProcessEnv): {
  target: string;
  changeOrigin: true;
} {
  return {
    target: graphqlServiceOrigin(env),
    changeOrigin: true,
  };
}
