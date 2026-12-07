import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import AdminUserManager, { type AdminUser } from "@/components/admin/AdminUserManager";

export default async function AdminUsersPage() {
  await connection();

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "admin" || !profile.is_active) {
    redirect("/");
  }

  const admin = createSupabaseAdminClient();
  const { data: users, error: usersError } = await admin
    .from("user_profiles")
    .select("id, username, display_name, role, is_active, created_at, created_by")
    .order("created_at", { ascending: false });

  if (usersError) {
    return (
      <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold">Usuarios</h1>
          <p className="mt-4 text-red-300" role="alert">No se pudieron cargar los usuarios: {usersError.message}</p>
        </div>
      </main>
    );
  }

  const profiles = users ?? [];
  const creatorIds = [...new Set(profiles.map((user) => user.created_by).filter((id): id is string => Boolean(id)))];
  const leaderIds = profiles.filter((user) => user.role === "leader").map((user) => user.id);

  const [creatorsResult, createdUsersResult, projectsResult] = await Promise.all([
    creatorIds.length
      ? admin.from("user_profiles").select("id, username, display_name").in("id", creatorIds)
      : Promise.resolve({ data: [], error: null }),
    leaderIds.length
      ? admin.from("user_profiles").select("created_by").in("created_by", leaderIds)
      : Promise.resolve({ data: [], error: null }),
    leaderIds.length
      ? admin.from("projects").select("owner_id").in("owner_id", leaderIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (creatorsResult.error || createdUsersResult.error || projectsResult.error) {
    return (
      <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold">Usuarios</h1>
          <p className="mt-4 text-red-300" role="alert">No se pudieron calcular las métricas de usuarios y proyectos.</p>
        </div>
      </main>
    );
  }

  const creatorNameById = new Map(
    (creatorsResult.data ?? []).map((creator) => [creator.id, creator.display_name ?? creator.username]),
  );
  const createdCountByLeader = new Map<string, number>();
  for (const created of createdUsersResult.data ?? []) {
    if (created.created_by) {
      createdCountByLeader.set(created.created_by, (createdCountByLeader.get(created.created_by) ?? 0) + 1);
    }
  }
  const projectCountByLeader = new Map<string, number>();
  for (const project of projectsResult.data ?? []) {
    if (project.owner_id) {
      projectCountByLeader.set(project.owner_id, (projectCountByLeader.get(project.owner_id) ?? 0) + 1);
    }
  }

  const adminUsers: AdminUser[] = profiles
    .filter((user): user is typeof user & { role: "admin" | "leader" | "user" } =>
      user.role === "admin" || user.role === "leader" || user.role === "user",
    )
    .map((user) => ({
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      role: user.role,
      isActive: user.is_active,
      createdAt: user.created_at,
      createdBy: user.created_by,
      createdByName: user.created_by ? creatorNameById.get(user.created_by) ?? null : null,
      createdUserCount: user.role === "leader" ? createdCountByLeader.get(user.id) ?? 0 : null,
      ownedProjectCount: user.role === "leader" ? projectCountByLeader.get(user.id) ?? 0 : null,
    }));

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Administración</p>
        <h1 className="mt-3 text-3xl font-bold">Usuarios</h1>
        <p className="mt-3 text-slate-400">Administra globalmente usuarios, roles y estados de acceso.</p>
        <div className="mt-8">
          <AdminUserManager users={adminUsers} />
        </div>
      </div>
    </main>
  );
}
