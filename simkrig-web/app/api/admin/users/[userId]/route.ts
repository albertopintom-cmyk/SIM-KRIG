import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isValidUsername, usernameToAuthEmail } from "@/lib/auth";

type RouteContext = { params: Promise<{ userId: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
  }

  const { userId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return NextResponse.json({ error: "El usuario no es válido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es válido." }, { status: 400 });
  }

  const input = typeof body === "object" && body !== null ? body as Record<string, unknown> : {};
  const action = typeof input.action === "string" ? input.action : null;
  if (action !== "edit" && action !== "activate" && action !== "deactivate" && action !== "reset-password") {
    return NextResponse.json({ error: "La acción no es válida." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
  }

  const { data: requester, error: requesterError } = await supabase
    .from("user_profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (requesterError) {
    return NextResponse.json({ error: `No se pudo verificar el rol: ${requesterError.message}` }, { status: 500 });
  }
  if (requester?.role !== "admin" || !requester.is_active) {
    return NextResponse.json({ error: "Acceso exclusivo para administradores." }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const { data: target, error: targetError } = await admin
    .from("user_profiles")
    .select("id, username, role, is_active, display_name")
    .eq("id", userId)
    .maybeSingle();
  if (targetError) {
    return NextResponse.json({ error: `No se pudo cargar el usuario: ${targetError.message}` }, { status: 500 });
  }
  if (!target) {
    return NextResponse.json({ error: "No se encontró el usuario solicitado." }, { status: 404 });
  }

  if (action === "edit") {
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

    if (username !== target.username) {
      const { data: existingProfile, error: existingError } = await admin
        .from("user_profiles")
        .select("id")
        .eq("username", username)
        .neq("id", userId)
        .maybeSingle();
      if (existingError) {
        return NextResponse.json({ error: `No se pudo validar el usuario: ${existingError.message}` }, { status: 500 });
      }
      if (existingProfile) {
        return NextResponse.json({ error: "Ese usuario ya está registrado." }, { status: 409 });
      }

      const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
        email: usernameToAuthEmail(username),
      });
      if (authUpdateError) {
        return NextResponse.json({ error: `No se pudo actualizar la cuenta Auth: ${authUpdateError.message}` }, { status: 500 });
      }
    }

    const { error: updateError } = await admin
      .from("user_profiles")
      .update({ username, display_name: displayName, role })
      .eq("id", userId);

    if (updateError) {
      return NextResponse.json({ error: `No se pudo actualizar el usuario: ${updateError.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  }

  if (action === "activate") {
    const { error: profileUpdateError } = await admin
      .from("user_profiles")
      .update({ is_active: true })
      .eq("id", userId);
    if (profileUpdateError) {
      return NextResponse.json({ error: `No se pudo activar el usuario: ${profileUpdateError.message}` }, { status: 500 });
    }

    const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
    if (authUpdateError) {
      await admin.from("user_profiles").update({ is_active: false }).eq("id", userId);
      return NextResponse.json({ error: `No se pudo activar la cuenta Auth: ${authUpdateError.message}` }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  if (action === "deactivate") {
    const { error: profileUpdateError } = await admin
      .from("user_profiles")
      .update({ is_active: false })
      .eq("id", userId);
    if (profileUpdateError) {
      return NextResponse.json({ error: `No se pudo desactivar el usuario: ${profileUpdateError.message}` }, { status: 500 });
    }

    const { error: banError } = await admin.auth.admin.updateUserById(userId, { ban_duration: "876000h" });
    if (banError) {
      await admin.from("user_profiles").update({ is_active: true }).eq("id", userId);
      return NextResponse.json({ error: `No se pudo desactivar la cuenta Auth: ${banError.message}` }, { status: 500 });
    }
    return NextResponse.json({ success: true });
  }

  if (!target.is_active) {
    return NextResponse.json({ error: "El usuario está desactivado." }, { status: 409 });
  }

  const temporaryPassword = randomBytes(18).toString("base64url");
  const { error: passwordError } = await admin.auth.admin.updateUserById(userId, {
    password: temporaryPassword,
    ban_duration: "none",
  });
  if (passwordError) {
    return NextResponse.json({ error: `No se pudo restablecer la contraseña: ${passwordError.message}` }, { status: 500 });
  }

  return NextResponse.json({ temporaryPassword });
}
