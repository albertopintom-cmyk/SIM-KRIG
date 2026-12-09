import { NextResponse } from "next/server";

const RETIRED_MODULE_MESSAGE =
  "Módulo retirado por reestructuración metodológica.";

export function POST() {
  return NextResponse.json(
    { error: RETIRED_MODULE_MESSAGE },
    { status: 404 },
  );
}

export function GET() {
  return NextResponse.json(
    { error: RETIRED_MODULE_MESSAGE },
    { status: 404 },
  );
}
