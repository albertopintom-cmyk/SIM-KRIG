import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export default async function MyProjectsPage() {
  await connection();

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "user" || !profile.is_active) {
    redirect("/");
  }

  const supabase = await createServerSupabaseClient();
  const { data: memberships, error: membershipsError } = await supabase
    .from("project_members")
    .select("project_id")
    .eq("user_id", profile.userId);

  if (membershipsError) {
    throw new Error(`No se pudieron cargar las asignaciones: ${membershipsError.message}`);
  }

  const projectIds = [...new Set((memberships ?? []).map((membership) => membership.project_id))];
  const { data: projects, error: projectsError } = projectIds.length
    ? await supabase
        .from("projects")
        .select("id, name, description, status, last_activity_at")
        .in("id", projectIds)
        .order("name", { ascending: true })
    : { data: [], error: null };

  if (projectsError) {
    throw new Error(`No se pudieron cargar los proyectos: ${projectsError.message}`);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
          Mis proyectos
        </p>
        <h1 className="mt-3 text-3xl font-bold">Proyectos asignados</h1>

        {(projects ?? []).length === 0 ? (
          <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-8 text-slate-300">
            No tienes proyectos asignados actualmente.
          </div>
        ) : (
          <section className="mt-8 grid gap-5 sm:grid-cols-2" aria-label="Mis proyectos">
            {(projects ?? []).map((project) => (
              <Link
                key={project.id}
                href={`/project/${project.id}`}
                className="group flex min-h-40 flex-col rounded-lg border border-slate-800 bg-slate-900 p-6 transition hover:border-cyan-400/60 hover:bg-slate-900/90"
              >
                <h2 className="text-xl font-semibold text-slate-100 group-hover:text-cyan-200">
                  {project.name}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-400">
                  {project.description || "Sin descripción"}
                </p>
                <span className="mt-4 text-sm font-semibold text-cyan-300">
                  Abrir proyecto
                </span>
              </Link>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
