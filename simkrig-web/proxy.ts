import {
  createServerClient,
  type CookieMethodsServer,
} from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function errorResponse(request: NextRequest, queryName: string, error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  const pathname = escapeHtml(request.nextUrl.pathname);
  const escapedQuery = escapeHtml(queryName);
  const escapedMessage = escapeHtml(message);

  return new NextResponse(
    `<!doctype html><html lang="es"><meta charset="utf-8"><title>Error de autenticación</title><body><main><h1>No se pudo cargar la sesión</h1><p>Ruta: ${pathname}</p><p>Consulta: ${escapedQuery}</p><pre>${escapedMessage}</pre></main></body></html>`,
    {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    },
  );
}

export async function proxy(request: NextRequest) {
  try {
    return await handleProxy(request);
  } catch (error) {
    console.error(error);
    return errorResponse(request, "proxy execution", error);
  }
}

async function handleProxy(request: NextRequest) {
  console.log("PROXY_START");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return errorResponse(
      request,
      "Supabase configuration",
      "Faltan las variables públicas de configuración de Supabase.",
    );
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: Parameters<
          NonNullable<CookieMethodsServer["setAll"]>
        >[0],
      ) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  let user;
  try {
    const {
      data: { user: authenticatedUser },
      error,
    } = await supabase.auth.getUser();

    if (error && error.name !== "AuthSessionMissingError") {
      console.error(error);
      return errorResponse(request, "auth.getUser", error);
    }
    user = authenticatedUser;
  } catch (error) {
    console.error(error);
    return errorResponse(request, "auth.getUser", error);
  }

  if (user) {
    console.log("PROXY_USER_OK");
  }

  if (user) {
    let profile;
    try {
      const { data: profiles, error: profileError } = await supabase
        .from("user_profiles")
        .select("is_active")
        .eq("id", user.id)
        .order("created_at", { ascending: true })
        .limit(1);
      if (profileError) {
        console.error(profileError);
        return errorResponse(request, "user_profiles (active status)", profileError);
      }
      profile = profiles?.[0] ?? null;
    } catch (error) {
      console.error(error);
      return errorResponse(request, "user_profiles (active status)", error);
    }

    console.log("PROXY_PROFILE_OK");
    if (!profile?.is_active) {
      try {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error(signOutError);
          return errorResponse(request, "auth.signOut", signOutError);
        }
      } catch (error) {
        console.error(error);
        return errorResponse(request, "auth.signOut", error);
      }
      console.log("PROXY_REDIRECT_LOGIN");
      const loginResponse = NextResponse.redirect(new URL("/login", request.url));
      response.cookies.getAll().forEach((cookie) => {
        loginResponse.cookies.set(cookie);
      });
      return loginResponse;
    }
  }

  if (!user && request.nextUrl.pathname !== "/login") {
    console.log("PROXY_REDIRECT_LOGIN");
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (user && request.nextUrl.pathname === "/login") {
    const redirectResponse = NextResponse.redirect(new URL("/", request.url));
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  console.log("PROXY_ALLOW");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
