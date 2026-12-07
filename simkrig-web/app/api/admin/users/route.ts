import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isValidUsername, usernameToAuthEmail } from "@/lib/auth";

async function requireAdmin() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { response: NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 }) };
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return { response: NextResponse.json({ error: `No se pudo verificar el rol: ${profileError.message}` }, { status: 500 }) };
  }
  if (profile?.role !== "admin" || !profile.is_active) {
    return { response: NextResponse.json({ error: "Acceso exclusivo para administradores." }, { status: 403 }) };
  }

  return { user };
}

export async function GET() {
  const authorization = await requireAdmin();
  if (authorization.response) return authorization.response;

  const admin = createSupabaseAdminClient();
  const { data: users, error: usersError } = await admin
    .from("user_profiles")
    .select("id, username, display_name, role, is_active, created_at, created_by")
    .order("created_at", { ascending: false });

  if (usersError) {
    return NextResponse.json({ error: `No se pudieron cargar los usuarios: ${usersError.message}` }, { status: 500 });
  }

  const creatorIds = [...new Set((users ?? []).map((user) => user.created_by).filter((id): id is string => Boolean(id)))];
  const { data: creators, error: creatorsError } = creatorIds.length
    ? await admin.from("user_profiles").select("id, username, display_name").in("id", creatorIds)
    : { data: [], error: null };

  if (creatorsError) {
    return NextResponse.json({ error: `No se pudieron cargar los creadores: ${creatorsError.message}` }, { status: 500 });
  }

  const leaderIds = (users ?? []).filter((user) => user.role === "leader").map((user) => user.id);
  const { data: createdUsers, error: createdUsersError } = leaderIds.length
    ? await admin.from("user_profiles").select("created_by").in("created_by", leaderIds)
    : { data: [], error: null };
  if (createdUsersError) {
    return NextResponse.json({ error: `No se pudo calcular usuarios creados: ${createdUsersError.message}` }, { status: 500 });
  }

  const { data: ownedProjects, error: ownedProjectsError } = leaderIds.length
    ? await admin.from("projects").select("owner_id").in("owner_id", leaderIds)
    : { data: [], error: null };
  if (ownedProjectsError) {
    return NextResponse.json({ error: `No se pudo calcular proyectos propios: ${ownedProjectsError.message}` }, { status: 500 });
  }

  const creatorNameById = new Map((creators ?? []).map((creator) => [creator.id, creator.display_name ?? creator.username]));
  const createdCountByLeader = new Map<string, number>();
  for (const created of createdUsers ?? []) {
    if (created.created_by) {
      createdCountByLeader.set(created.created_by, (createdCountByLeader.get(created.created_by) ?? 0) + 1);
    }
  }
  const projectCountByLeader = new Map<string, number>();
  for (const project of ownedProjects ?? []) {
    if (project.owner_id) {
      projectCountByLeader.set(project.owner_id, (projectCountByLeader.get(project.owner_id) ?? 0) + 1);
    }
  }

  return NextResponse.json({
    users: (users ?? []).map((user) => ({
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
      createdBy: user.created_by,
      createdByName: user.created_by ? creatorNameById.get(user.created_by) ?? null : null,
      createdUserCount: user.role === "leader" ? createdCountByLeader.get(user.id) ?? 0 : null,
      ownedProjectCount: user.role === "leader" ? projectCountByLeader.get(user.id) ?? 0 : null,
    })),
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
  }

  const authorization = await requireAdmin();
  if (authorization.response) return authorization.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es válido." }, { status: 400 });
  }

  const input = typeof body === "object" && body !== null ? body as Record<string, unknown> : {};
  const displayName = typeof input.displayName === "string" ? input.displayName.trim() : "";
  const username = typeof input.username === "string" ? input.username.trim().toLowerCase() : "";
  const role = typeof input.role === "string" ? input.role : "";

  if (!displayName || displayName.length > 100) {
    return NextResponse.json({ error: "Ingresa un nombre visible válido." }, { status: 400 });
  }
  if (!isValidUsername(username)) {
    return NextResponse.json({ error: "Ingresa un usuario válido de 3 a 64 caracteres." }, { status: 400 });
  }
  if (role !== "admin" && role !== "leader" && role !== "user") {
    return NextResponse.json({ error: "El rol seleccionado no es válido." }, { status: 400 });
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
        role,
        is_active: true,
        created_by: authorization.user.id,
      },
      { onConflict: "id" },
    );

  if (profileError) {
    await admin.auth.admin.deleteUser(authData.user.id);
    return NextResponse.json({ error: `No se pudo guardar el perfil: ${profileError.message}` }, { status: 500 });
  }

  return NextResponse.json({
    user: {
      id: authData.user.id,
      username,
      displayName,
      role,
      isActive: true,
      createdAt: authData.user.created_at,
    },
    temporaryPassword,
  }, { status: 201 });
}
