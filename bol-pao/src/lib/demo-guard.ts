/**
 * The demo has no login. In production the API refuses to serve unless the operator
 * explicitly accepts that risk, so children's recordings are never exposed by accident.
 */
export function isApiAllowed(env: { NODE_ENV?: string; ALLOW_UNAUTHENTICATED_DEMO?: string }): boolean {
  return env.NODE_ENV !== "production" || env.ALLOW_UNAUTHENTICATED_DEMO === "true";
}
