import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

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

  const action = typeof body === "object" && body !== null && "action" in body
    ? body.action
    : null;
  if (
    action !== "activate" &&
    action !== "deactivate" &&
    action !== "reset-password" &&
    action !== "assign-project" &&
    action !== "remove-project"
  ) {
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

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) {
    return NextResponse.json({ error: `No se pudo verificar el rol: ${profileError.message}` }, { status: 500 });
  }
  if (profile?.role !== "leader" || !profile.is_active) {
    return NextResponse.json({ error: "Acceso exclusivo para Leaders activos." }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  const { data: target, error: targetError } = await admin
    .from("user_profiles")
    .select("id, role, is_active, created_by")
    .eq("id", userId)
    .maybeSingle();
  if (targetError) {
    return NextResponse.json({ error: `No se pudo cargar el usuario: ${targetError.message}` }, { status: 500 });
  }
  if (!target || target.role !== "user" || target.created_by !== user.id) {
    return NextResponse.json({ error: "No se encontró un usuario propio solicitado." }, { status: 404 });
  }

  if (action === "assign-project") {
    const projectId = typeof body === "object" && body !== null && "projectId" in body
      ? String(body.projectId ?? "")
      : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(projectId)) {
      return NextResponse.json({ error: "El proyecto seleccionado no es válido." }, { status: 400 });
    }

    const { data: ownedProject, error: ownedProjectError } = await admin
      .from("projects")
      .select("id")
      .eq("id", projectId)
      .eq("owner_id", user.id)
      .maybeSingle();
    if (ownedProjectError) {
      return NextResponse.json({ error: `No se pudo validar el proyecto: ${ownedProjectError.message}` }, { status: 500 });
    }
    if (!ownedProject) {
      return NextResponse.json({ error: "No puedes asignar un proyecto ajeno." }, { status: 404 });
    }

    const [{ data: currentMembership, error: currentMembershipError }, { data: targetMembership, error: targetMembershipError }] =
      await Promise.all([
        admin
          .from("project_members")
          .select("user_id, project_id")
          .eq("user_id", userId)
          .maybeSingle(),
        admin
          .from("project_members")
          .select("user_id, project_id")
          .eq("project_id", projectId)
          .maybeSingle(),
      ]);

    if (currentMembershipError) {
      return NextResponse.json({ error: `No se pudo consultar la asignación actual: ${currentMembershipError.message}` }, { status: 500 });
    }
    if (targetMembershipError) {
      return NextResponse.json({ error: `No se pudo consultar el proyecto seleccionado: ${targetMembershipError.message}` }, { status: 500 });
    }
    if (targetMembership && targetMembership.user_id !== userId) {
      return NextResponse.json({ error: "Ese proyecto ya está asignado a otro usuario." }, { status: 409 });
    }

    let assignmentError;
    if (currentMembership) {
      ({ error: assignmentError } = await admin
        .from("project_members")
        .update({ project_id: projectId })
        .eq("user_id", userId));
    } else {
      ({ error: assignmentError } = await admin
        .from("project_members")
        .insert({ user_id: userId, project_id: projectId }));
    }

    if (assignmentError) {
      return NextResponse.json({ error: `No se pudo asignar el proyecto: ${assignmentError.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, projectId });
  }

  if (action === "remove-project") {
    const { error: removalError } = await admin
      .from("project_members")
      .delete()
      .eq("user_id", userId);
    if (removalError) {
      return NextResponse.json({ error: `No se pudo quitar la asignación: ${removalError.message}` }, { status: 500 });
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

    const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
      ban_duration: "none",
    });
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

    const { error: banError } = await admin.auth.admin.updateUserById(userId, {
      ban_duration: "876000h",
    });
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
