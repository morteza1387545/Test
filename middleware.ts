import NextAuth from "next-auth";
import createMiddleware from "next-intl/middleware";

import { routing } from "@/lib/i18n/routing";
import { authConfig } from "@/lib/auth/config";
import { isProtectedPathname, stripLocalePrefix } from "@/lib/auth/protected-paths";

// A second, edge-safe Auth.js instance built only from `authConfig` (no
// Prisma adapter, no Credentials provider) — the same pattern used by
// `@/lib/auth`'s full instance would break on the Edge runtime.
const { auth } = NextAuth(authConfig);

const intlMiddleware = createMiddleware(routing);

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = Boolean(req.auth?.user);

  if (isProtectedPathname(nextUrl.pathname, routing.locales) && !isLoggedIn) {
    const locale = nextUrl.pathname.startsWith("/en") ? "en" : routing.defaultLocale;
    const loginPath = locale === routing.defaultLocale ? "/login" : `/${locale}/login`;

    // Stripped of its locale prefix so next-intl's locale-aware router
    // can re-add the *current* locale when it reads this back after
    // sign-in, instead of the prefix doubling up.
    const callbackUrl = stripLocalePrefix(nextUrl.pathname, routing.locales);

    const redirectUrl = new URL(loginPath, nextUrl.origin);
    redirectUrl.searchParams.set("callbackUrl", callbackUrl);
    return Response.redirect(redirectUrl);
  }

  return intlMiddleware(req);
});

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
