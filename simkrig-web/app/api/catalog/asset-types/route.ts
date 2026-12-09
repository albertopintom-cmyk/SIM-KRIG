import { randomUUID } from "node:crypto";
import { connection, NextResponse } from "next/server";
import {
  getCurrentProfile,
  getServerSupabaseClientForRequest,
} from "@/lib/auth/getCurrentProfile";
import { canReadAssetTypes } from "@/lib/projects/authorization.mjs";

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

export async function GET() {
  await connection();
  const requestId = randomUUID();
  let profile: Awaited<ReturnType<typeof getCurrentProfile>>;

  try {
    profile = await getCurrentProfile();
  } catch (error) {
    console.error(`[${requestId}] Failed to resolve asset catalog profile`, error);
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
  if (!canReadAssetTypes(profile)) {
    return errorResponse(
      403,
      requestId,
      "FORBIDDEN",
      "No tienes permisos para consultar el catálogo.",
    );
  }

  const supabase = await getServerSupabaseClientForRequest();
  const { data: assetTypes, error } = await supabase
    .schema("catalog")
    .from("asset_types")
    .select("id, code, name, description")
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (error) {
    console.error(`[${requestId}] Failed to load catalog.asset_types`, error);
    return errorResponse(
      500,
      requestId,
      "ASSET_TYPES_LOOKUP_FAILED",
      "No se pudieron cargar los tipos de activo.",
    );
  }

  return NextResponse.json({
    data: assetTypes ?? [],
    meta: { requestId },
  });
}
