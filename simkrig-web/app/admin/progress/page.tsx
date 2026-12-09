import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type GroupProgress = {
  projectId: string;
  groupName: string;
  projectName: string;
  fileCount: number;
  lastActivity: string;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export default function AdminProgressPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 p-8 text-slate-300">
          Cargando avance…
        </main>
      }
    >
      <AdminProgressContent />
    </Suspense>
  );
}

async function loadProgressRows(): Promise<GroupProgress[]> {
  const admin = createSupabaseAdminClient();
  const { data: projects, error: projectsError } = await admin
    .from("projects")
    .select("id, name, last_activity_at")
    .eq("project_type", "group")
    .order("last_activity_at", { ascending: false });

  if (projectsError) {
    throw new Error(`Consulta projects: ${projectsError.message}`);
  }

  const projectIds = (projects ?? []).map((project) => project.id);
  const { data: memberships, error: membershipsError } = projectIds.length
    ? await admin
        .from("project_members")
        .select("user_id, project_id")
        .in("project_id", projectIds)
    : { data: [], error: null };

  if (membershipsError) {
    throw new Error(`Consulta project_members: ${membershipsError.message}`);
  }

  const userIds = [...new Set((memberships ?? []).map((item) => item.user_id))];
  const { data: profiles, error: profilesError } = userIds.length
    ? await admin
        .from("user_profiles")
        .select("id, username, display_name")
        .in("id", userIds)
    : { data: [], error: null };

  if (profilesError) {
    throw new Error(`Consulta user_profiles: ${profilesError.message}`);
  }

  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const membersByProject = new Map(
    (memberships ?? []).map((membership) => [
      membership.project_id,
      membership.user_id,
    ]),
  );

  return Promise.all(
    (projects ?? []).map(async (project) => {
      const { count, error } = await admin
        .from("project_files")
        .select("id", { count: "exact", head: true })
        .eq("project_id", project.id);

      if (error) {
        throw new Error(`Consulta project_files: ${error.message}`);
      }

      const group = profilesById.get(membersByProject.get(project.id) ?? "");
      return {
        projectId: project.id,
        groupName: group?.display_name ?? group?.username ?? "Grupo sin asignar",
        projectName: project.name,
        fileCount: count ?? 0,
        lastActivity: project.last_activity_at
          ? new Date(project.last_activity_at).toLocaleString("es-CL")
          : "Sin actividad",
      };
    }),
  );
}

async function AdminProgressContent() {
  await connection();
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "admin" || !profile.is_active) redirect("/");

  let rows: GroupProgress[];
  let errorMessage: string | null = null;
  try {
    rows = await loadProgressRows();
  } catch (error) {
    rows = [];
    errorMessage = getErrorMessage(error);
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
          ADMINISTRACIÓN
        </p>
        <h1 className="mt-3 text-3xl font-bold">Avance de proyectos</h1>
        {errorMessage ? (
          <p className="mt-6 rounded-lg border border-red-500/40 bg-red-950/30 p-4 text-red-200" role="alert">
            No se pudo cargar el avance: {errorMessage}
          </p>
        ) : (
          <div className="mt-8 overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-slate-900 text-slate-300">
                <tr>
                  <th className="p-4">Grupo</th>
                  <th className="p-4">Proyecto</th>
                  <th className="p-4">N° Archivos</th>
                  <th className="p-4">Última Actividad</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr className="border-t border-slate-800" key={row.projectId}>
                    <td className="p-4">{row.groupName}</td>
                    <td className="p-4">{row.projectName}</td>
                    <td className="p-4">{row.fileCount}</td>
                    <td className="p-4">{row.lastActivity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && (
              <p className="p-6 text-slate-400">
                Todavía no hay proyectos de grupo.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
