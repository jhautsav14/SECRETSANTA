import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  // Prune oversized legacy pass cookies if accumulated in browser
  for (const cookieName of ["ss_org_passes", "ss_part_passes"]) {
    const raw = request.cookies.get(cookieName)?.value;
    if (raw && raw.length > 512) {
      response.cookies.delete(cookieName);
    }
  }

  // Fast-path: skip Supabase entirely if visitor has no Supabase auth cookies
  const hasSbCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));
  if (!hasSbCookie) {
    return response;
  }

  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return response;
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  try {
    // Local JWKS claim verification (fast); falls back to refresh only if claims missing/expired
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) {
      await supabase.auth.getUser();
    }
  } catch {
    // Do not block requests on transient auth errors
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|avatars/|illustrations/).*)",
  ],
};
