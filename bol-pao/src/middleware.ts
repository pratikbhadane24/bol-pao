import { NextResponse, type NextRequest } from "next/server";
import { isApiAllowed } from "@/lib/demo-guard";
import { clientIp, createDemoLimiter, isPublicDemo } from "@/lib/demo-limits";

const demoLimiter = createDemoLimiter();

const refuse = (status: number, error: string, headers?: Record<string, string>) =>
  NextResponse.json({ success: false, data: null, error }, { status, headers });

export function middleware(req: NextRequest) {
  if (!isApiAllowed(process.env)) return refuse(503, "This demo has no login and is disabled in production.");
  if (!isPublicDemo(process.env)) return NextResponse.next();

  const decision = demoLimiter.check({
    path: req.nextUrl.pathname,
    method: req.method,
    ip: clientIp(req.headers),
    now: Date.now(),
  });
  if (decision.allowed) return NextResponse.next();
  const retry = decision.retryAfterSec ? { "retry-after": String(decision.retryAfterSec) } : undefined;
  return refuse(decision.status, decision.error, retry);
}

export const config = { matcher: "/api/:path*" };
