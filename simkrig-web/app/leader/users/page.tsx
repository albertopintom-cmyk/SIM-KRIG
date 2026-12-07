import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import LeaderUserManager, { type LeaderUser } from "@/components/leader/LeaderUserManager";

export default async function LeaderUsersPage() {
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
    .from("user_profiles")
    .select("id, username, display_name, is_active, created_at")
    .eq("role", "user")
    .eq("created_by", profile.userId)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100">
        <div className="mx-auto max-w-6xl">
          <h1 className="text-2xl font-bold">Usuarios</h1>
          <p className="mt-4 text-red-300" role="alert">
            No se pudieron cargar los usuarios: {error.message}
          </p>
        </div>
      </main>
    );
  }

  const users: LeaderUser[] = (data ?? []).map((user) => ({
    id: user.id,
    username: user.username,
    displayName: user.display_name ?? user.username,
    isActive: user.is_active,
    createdAt: user.created_at,
  }));

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Panel Leader</p>
        <h1 className="mt-3 text-3xl font-bold">Usuarios</h1>
        <p className="mt-3 text-slate-400">
          Administra únicamente los usuarios creados por ti.
        </p>
        <div className="mt-8">
          <LeaderUserManager users={users} />
        </div>
      </div>
    </main>
  );
}
