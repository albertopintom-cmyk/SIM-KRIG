import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import GroupCreationForm from "@/components/admin/GroupCreationForm";
import GroupManagement, { type AdminLeader } from "@/components/admin/GroupManagement";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type ExistingProjectOption = {
  id: string;
  name: string;
  projectType: string;
  assignedGroupId: string | null;
  assignedGroupName: string | null;
};

export default function AdminGroupsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
          <div className="mx-auto max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
              ADMINISTRACIÓN
            </p>
            <h1 className="mt-3 text-3xl font-bold">Crear Leader</h1>
            <p className="mt-3 text-slate-400">
              Cargando administración…
            </p>
          </div>
        </main>
      }
    >
      <AdminGroupsContent />
    </Suspense>
  );
}

async function AdminGroupsContent() {
  await connection();
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "admin" || !profile.is_active) {
    redirect("/");
  }

  let leaders: AdminLeader[] = [];
  let existingProjects: ExistingProjectOption[] = [];
  let errorMessage: string | null = null;

  try {
    const admin = createSupabaseAdminClient();
    const { data: profiles, error: groupsError } = await admin
      .from("user_profiles")
      .select("id, username, display_name, is_active")
      .eq("role", "leader")
      .order("created_at", { ascending: false });
    if (groupsError) throw new Error(`Consulta user_profiles (leaders): ${groupsError.message}`);

    const groupIds = (profiles ?? []).map((group) => group.id);
    const { data: memberships, error: membershipError } = await admin
      .from("project_members")
      .select("user_id, project_id");
    if (membershipError) throw new Error(`Consulta project_members: ${membershipError.message}`);

    const { data: projects, error: projectsError } = await admin
      .from("projects")
      .select("id, name, project_type")
      .order("created_at", { ascending: false });
    if (projectsError) throw new Error(`Consulta projects: ${projectsError.message}`);

    const profileNameById = new Map(
      (profiles ?? []).map((group) => [
        group.id,
        group.display_name ?? group.username,
      ]),
    );
    const groupByProject = new Map(
      (memberships ?? []).map((membership) => [
        membership.project_id,
        membership.user_id,
      ]),
    );
    existingProjects = (projects ?? []).map((project) => {
      const assignedGroupId = groupByProject.get(project.id) ?? null;
      return {
        id: project.id,
        name: project.name,
        projectType: project.project_type,
        assignedGroupId,
        assignedGroupName: assignedGroupId
          ? profileNameById.get(assignedGroupId) ?? "Leader existente"
          : null,
      };
    });

    const groupMemberships = (memberships ?? []).filter((membership) =>
      groupIds.includes(membership.user_id),
    );
    const projectIds = groupMemberships.map((membership) => membership.project_id);
    const { data: assignedProjects, error: assignedProjectsError } = projectIds.length
      ? await admin.from("projects").select("id, name").in("id", projectIds)
      : { data: [], error: null };
    if (assignedProjectsError) throw new Error(`Consulta projects asignados: ${assignedProjectsError.message}`);

    const projectNames = new Map(
      (assignedProjects ?? []).map((project) => [project.id, project.name]),
    );
    const projectByLeader = new Map(
      groupMemberships.map((membership) => [
        membership.user_id,
        projectNames.get(membership.project_id) ?? "Sin asignar",
      ]),
    );
    leaders = (profiles ?? []).map((leader) => ({
      id: leader.id,
      leaderName: leader.display_name ?? leader.username,
      username: leader.username,
      isActive: leader.is_active,
      isAssigned: projectByLeader.has(leader.id),
      projectName: projectByLeader.get(leader.id) ?? "Sin asignar",
    }));
  } catch (error) {
    errorMessage =
      typeof error === "object" && error !== null && "message" in error
        ? String(error.message)
        : String(error);
  }

  if (errorMessage) {
    return (
      <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
        <h1 className="text-2xl font-bold">Error al cargar Leaders</h1>
        <p className="mt-4 text-red-300" role="alert">{errorMessage}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
          ADMINISTRACIÓN
        </p>
        <h1 className="mt-3 text-3xl font-bold">Crear Leader</h1>
        <p className="mt-3 text-slate-400">
          Crea y administra Leaders. También puedes vincular proyectos existentes sin borrar sus datos.
        </p>
        <GroupCreationForm />
        <GroupManagement leaders={leaders} existingProjects={existingProjects} />
      </div>
    </main>
  );
}
