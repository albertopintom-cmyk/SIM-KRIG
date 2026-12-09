import { randomUUID } from "node:crypto";
import { connection, NextResponse } from "next/server";
import {
  getCurrentProfile,
  getServerSupabaseClientForRequest,
} from "@/lib/auth/getCurrentProfile";
import { canCreateProjects } from "@/lib/projects/authorization.mjs";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ALLOWED_PROPERTIES = new Set(["name", "description", "assetTypeId"]);

function errorResponse(
  status: number,
  requestId: string,
  code: string,
  message: string,
) {
  return NextResponse.json(
    { error: { code, message }, meta: { requestId } },
    { status },
  );
}

export async function POST(request: Request) {
  await connection();
  const requestId = randomUUID();
  let profile: Awaited<ReturnType<typeof getCurrentProfile>>;

  try {
    profile = await getCurrentProfile();
  } catch (error) {
    console.error(`[${requestId}] Failed to resolve project creator profile`, error);
    return errorResponse(
      500,
      requestId,
      "PROFILE_LOOKUP_FAILED",
      "No se pudo validar la sesión.",
    );
  }

  if (!profile) {
    return errorResponse(
      401,
      requestId,
      "AUTHENTICATION_REQUIRED",
      "Debes iniciar sesión.",
    );
  }
  if (!canCreateProjects(profile)) {
    return errorResponse(
      403,
      requestId,
      "FORBIDDEN",
      "Solo Admin y Leader pueden crear proyectos.",
    );
  }

  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) {
    return errorResponse(
      403,
      requestId,
      "INVALID_ORIGIN",
      "Solicitud no permitida.",
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(
      400,
      requestId,
      "INVALID_REQUEST",
      "El cuerpo de la solicitud no es válido.",
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body) ||
    Object.keys(body).some((property) => !ALLOWED_PROPERTIES.has(property))
  ) {
    return errorResponse(
      400,
      requestId,
      "INVALID_REQUEST",
      "La solicitud contiene propiedades no permitidas.",
    );
  }

  const input = body as Record<string, unknown>;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const description =
    typeof input.description === "string" ? input.description.trim() : "";
  const assetTypeId =
    typeof input.assetTypeId === "string" ? input.assetTypeId.trim() : "";

  if (name.length < 3 || name.length > 120) {
    return errorResponse(
      400,
      requestId,
      "INVALID_NAME",
      "El nombre debe tener entre 3 y 120 caracteres.",
    );
  }
  if (description.length < 10 || description.length > 2000) {
    return errorResponse(
      400,
      requestId,
      "INVALID_DESCRIPTION",
      "La descripción debe tener entre 10 y 2000 caracteres.",
    );
  }
  if (!UUID_PATTERN.test(assetTypeId)) {
    return errorResponse(
      400,
      requestId,
      "INVALID_ASSET_TYPE_ID",
      "El tipo de activo seleccionado no es válido.",
    );
  }

  const supabase = await getServerSupabaseClientForRequest();
  const { data: assetType, error: assetTypeError } = await supabase
    .schema("catalog")
    .from("asset_types")
    .select("id")
    .eq("id", assetTypeId)
    .eq("is_active", true)
    .maybeSingle();

  if (assetTypeError) {
    console.error(`[${requestId}] Failed to validate catalog.asset_types`, assetTypeError);
    return errorResponse(
      500,
      requestId,
      "ASSET_TYPE_LOOKUP_FAILED",
      "No se pudo validar el tipo de activo.",
    );
  }
  if (!assetType) {
    return errorResponse(
      422,
      requestId,
      "ASSET_TYPE_NOT_ACTIVE",
      "El tipo de activo no existe o no está activo.",
    );
  }

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .insert({
      name,
      description,
      owner_id: profile.userId,
      status: "active",
      asset_type_id: assetTypeId,
      archived_at: null,
      archived_by: null,
    })
    .select("id, name, description, asset_type_id, status")
    .single();

  if (projectError) {
    if (projectError.code === "42501") {
      console.error(`[${requestId}] RLS rejected project creation`, projectError);
      return errorResponse(
        403,
        requestId,
        "PROJECT_CREATION_FORBIDDEN",
        "La política de acceso no permite crear este proyecto.",
      );
    }

    console.error(`[${requestId}] Failed to create project`, projectError);
    return errorResponse(
      500,
      requestId,
      "PROJECT_CREATION_FAILED",
      "No se pudo crear el proyecto.",
    );
  }

  return NextResponse.json(
    {
      data: {
        id: project.id,
        name: project.name,
        description: project.description,
        assetTypeId: project.asset_type_id,
        status: project.status,
      },
      meta: { requestId },
    },
    { status: 201 },
  );
}
