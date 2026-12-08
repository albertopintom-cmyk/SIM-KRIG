import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function QueryError({
  queryName,
  message,
}: {
  queryName: string;
  message: string;
}) {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-bold">No se pudo cargar Mis Proyectos</h1>
        <p className="mt-4 text-slate-300">Ruta: /my-projects</p>
        <p className="mt-2 text-red-300" role="alert">
          Failed loading {queryName}: {message}
        </p>
      </div>
    </main>
  );
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default async function MyProjectsPage() {
  await connection();

  let profile: Awaited<ReturnType<typeof getCurrentProfile>>;
  try {
    profile = await getCurrentProfile();
  } catch (error) {
    return (
      <QueryError
        queryName="getCurrentProfile"
        message={getErrorMessage(error)}
      />
    );
  }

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
    return (
      <QueryError
        queryName="project_members (memberships)"
        message={membershipsError.message}
      />
    );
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
    return (
      <QueryError
        queryName="projects"
        message={projectsError.message}
      />
    );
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
