import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { ACCESS_COOKIE } from "@/lib/auth/cookie-names";
import { isClientAllowedPath } from "@/lib/auth/client-portal";

type AccessHints = {
  ok: boolean;
  roles: string[];
};

async function readAccess(request: NextRequest): Promise<AccessHints> {
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (!token || !process.env.JWT_SECRET) return { ok: false, roles: [] };

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET)
    );
    if (payload.typ !== "access" || !payload.sub) {
      return { ok: false, roles: [] };
    }
    const roles = Array.isArray(payload.roles)
      ? payload.roles.filter((r): r is string => typeof r === "string")
      : [];
    return { ok: true, roles };
  } catch {
    return { ok: false, roles: [] };
  }
}

/** Public website pages (app/(site)). The staff/client dashboard lives at /dashboard. */
const SITE_PATHS = new Set([
  "/about",
  "/our-work",
  "/know-your-rights",
  "/gallery",
  "/contact",
  "/robots.txt",
  "/sitemap.xml",
]);

function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname === "/login" ||
    pathname.startsWith("/legal") ||
    SITE_PATHS.has(pathname)
  );
}

/**
 * Login-first gate:
 * - Everyone sees the public website at "/" and the site pages
 * - Guests → /login for portal routes
 * - Signed-in users on /login → /dashboard
 * - Client-only sessions → allowlisted portal paths only
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/login";
  const access = await readAccess(request);

  if (!access.ok && !isPublicPath(pathname)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (access.ok && isLogin) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (
    access.ok &&
    access.roles.length > 0 &&
    access.roles.every((r) => r === "client") &&
    !isPublicPath(pathname) &&
    !isClientAllowedPath(pathname)
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|favicon.ico|images|api).*)"],
};
