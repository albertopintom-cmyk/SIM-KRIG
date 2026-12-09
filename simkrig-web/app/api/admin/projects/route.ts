import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error: {
        code: "ENDPOINT_RETIRED",
        message: "Usa POST /api/projects para crear proyectos.",
      },
    },
    { status: 410 },
  );
}
