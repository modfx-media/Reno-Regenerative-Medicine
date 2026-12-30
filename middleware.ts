import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isHiddenBlogPath } from "./app/(site)/lib/posts";

const DRAFT_COOKIE = "__prerender_bypass";
const DRAFT_ROUTE = "/next/draft";

function rewriteTo(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  return NextResponse.rewrite(url);
}

/**
 * Public pages stay static. A request carrying the draft cookie is served by
 * the dynamic draft route instead. `cms_draft=off` is the exit: the draft
 * route redirects there when a path has no draft to show.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isHiddenBlogPath(pathname)) return rewriteTo(request, "/__hidden_blog__");

  const previewing =
    request.cookies.has(DRAFT_COOKIE) &&
    request.nextUrl.searchParams.get("cms_draft") !== "off" &&
    !pathname.startsWith("/next/");
  if (previewing) return rewriteTo(request, `${DRAFT_ROUTE}${pathname}`);

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|admin|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
