import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

async function getProject(id: string) {
  const supabase = await createServerSupabaseClient();
  const { data: project, error } = await supabase
    .from("projects")
    .select("id, name, description, status")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return project;
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
          <div className="mx-auto max-w-5xl">
            <p className="text-slate-400">Cargando proyecto…</p>
          </div>
        </main>
      }
    >
      <ProjectContent params={params} />
    </Suspense>
  );
}

async function ProjectContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const project = await getProject(id);

  if (!project) {
    return (
      <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-3xl font-bold">Proyecto no encontrado</h1>
          <Link
            className="mt-6 inline-block text-cyan-300 hover:text-cyan-200"
            href="/"
          >
            Volver a Mis Proyectos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-16 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <Link
          className="text-sm text-cyan-300 transition hover:text-cyan-200"
          href="/"
        >
          ← Mis Proyectos
        </Link>

        <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6 sm:p-8">
          <h1 className="text-3xl font-bold">Proyecto: {project.name}</h1>
          <div className="mt-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">
              Descripción
            </h2>
            <p className="mt-2 leading-7 text-slate-200">
              {project.description || "Sin descripción"}
            </p>
          </div>
          <p className="mt-5 text-slate-300">
            Estado: <span className="font-medium">{project.status}</span>
          </p>
        </section>

        <section className="mt-12">
          <Link
            className="block rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-cyan-400"
            href={`/project/${project.id}/data`}
          >
            <h2 className="text-lg font-semibold">Datos</h2>
          </Link>
        </section>
      </div>
    </main>
  );
}
