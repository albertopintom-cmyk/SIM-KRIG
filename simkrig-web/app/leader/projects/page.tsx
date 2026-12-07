import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import LeaderProjectManager, { type LeaderProject } from "@/components/leader/LeaderProjectManager";

export default async function LeaderProjectsPage() {
  await connection();

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "leader" || !profile.is_active) {
    redirect("/");
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("projects")
    .select("id, name, description, status, created_at, last_activity_at")
    .eq("owner_id", profile.userId)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold">Proyectos</h1>
          <p className="mt-4 text-red-300" role="alert">
            No se pudieron cargar los proyectos: {error.message}
          </p>
        </div>
      </main>
    );
  }

  const projects: LeaderProject[] = (data ?? []).map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description,
    status: project.status,
    createdAt: project.created_at,
    lastActivityAt: project.last_activity_at,
  }));

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Panel Leader</p>
        <h1 className="mt-3 text-3xl font-bold">Proyectos</h1>
        <p className="mt-3 text-slate-400">Administra únicamente los proyectos propios.</p>
        <div className="mt-8">
          <LeaderProjectManager projects={projects} />
        </div>
      </div>
    </main>
  );
}
