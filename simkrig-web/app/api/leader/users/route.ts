import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isValidUsername, usernameToAuthEmail } from "@/lib/auth";

async function requireLeader() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 }) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return {
      error: NextResponse.json(
        { error: `No se pudo verificar el rol: ${profileError.message}` },
        { status: 500 },
      ),
    };
  }
  if (profile?.role !== "leader" || !profile.is_active) {
    return {
      error: NextResponse.json(
        { error: "Acceso exclusivo para Leaders activos." },
        { status: 403 },
      ),
    };
  }

  return { user };
}

export async function GET() {
  const authorization = await requireLeader();
  if (authorization.error) {
    return authorization.error;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("user_profiles")
    .select("id, username, display_name, is_active, created_at")
    .eq("role", "user")
    .eq("created_by", authorization.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: `No se pudieron cargar los usuarios: ${error.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json({ users: data ?? [] });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
  }

  const authorization = await requireLeader();
  if (authorization.error) {
    return authorization.error;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es válido." }, { status: 400 });
  }

  const input = typeof body === "object" && body !== null ? body as Record<string, unknown> : {};
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const username = typeof input.username === "string" ? input.username.trim().toLowerCase() : "";

  if (!displayName || displayName.length > 100) {
    return NextResponse.json({ error: "Ingresa un nombre visible válido." }, { status: 400 });
  }
  if (!isValidUsername(username)) {
    return NextResponse.json({ error: "Ingresa un usuario válido de 3 a 64 caracteres." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: existingProfile, error: usernameError } = await admin
    .from("user_profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (usernameError) {
    return NextResponse.json({ error: `No se pudo validar el usuario: ${usernameError.message}` }, { status: 500 });
  }
  if (existingProfile) {
    return NextResponse.json({ error: "Ese usuario ya está registrado." }, { status: 409 });
  }

  const temporaryPassword = randomBytes(18).toString("base64url");
  const { data: authData, error: createUserError } = await admin.auth.admin.createUser({
    email: usernameToAuthEmail(username),
    password: temporaryPassword,
    email_confirm: true,
  });

  if (createUserError || !authData.user) {
    return NextResponse.json(
      {
        error: createUserError
          ? `No se pudo crear la cuenta Auth: ${createUserError.message}`
          : "Supabase Auth no devolvió la cuenta creada.",
      },
      { status: 500 },
    );
  }

  const { error: profileError } = await admin
    .from("user_profiles")
    .upsert(
      {
        id: authData.user.id,
        username,
        display_name: displayName,
        role: "user",
        is_active: true,
        created_by: authorization.user.id,
      },
      { onConflict: "id" },
    );

  if (profileError) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return NextResponse.json(
      { error: `No se pudo guardar el perfil: ${profileError.message}` },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      user: {
        id: authData.user.id,
        username,
        displayName,
        isActive: true,
        createdAt: authData.user.created_at,
      },
      temporaryPassword,
    },
    { status: 201 },
  );
}
