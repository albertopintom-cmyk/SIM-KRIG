import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const iconStyles =
  "grid h-12 w-12 place-items-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-lg font-bold text-cyan-300";

export default async function LeaderDashboardPage() {
  await connection();

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "leader" || !profile.is_active) {
    redirect("/");
  }

  const admin = createSupabaseAdminClient();
  const [usersResult, projectsResult] = await Promise.all([
    admin
      .from("user_profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "user")
      .eq("created_by", profile.userId),
    admin
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", profile.userId),
  ]);

  const userCount = usersResult.error ? 0 : usersResult.count ?? 0;
  const projectCount = projectsResult.error ? 0 : projectsResult.count ?? 0;

  const cards = [
    {
      id: "usuarios",
      title: "Usuarios",
      description: "Crear y administrar usuarios propios creados bajo tu responsabilidad.",
      icon: "U",
      count: `${userCount} usuario${userCount === 1 ? "" : "s"}`,
      href: "/leader/users",
    },
    {
      id: "proyectos",
      title: "Proyectos",
      description: "Crear, revisar y administrar tus proyectos propios.",
      icon: "P",
      count: `${projectCount} proyecto${projectCount === 1 ? "" : "s"}`,
      href: "/leader/projects",
    },
    {
      id: "avance",
      title: "Avance",
      description: "Consultar estadísticas y avance de tus proyectos propios.",
      icon: "A",
      count: "Seguimiento",
      href: "#avance",
    },
  ];

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
          Panel Leader
        </p>
        <h1 className="mt-3 text-3xl font-bold">Dashboard Leader</h1>
        <p className="mt-3 max-w-2xl text-slate-400">
          Gestiona únicamente tus usuarios y proyectos propios.
        </p>

        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Módulos Leader">
          {cards.map((card) => (
            <a
              key={card.id}
              id={card.id}
              href={card.href}
              className="group flex min-h-48 flex-col rounded-lg border border-slate-800 bg-slate-900 p-6 transition hover:border-cyan-400/60 hover:bg-slate-900/90"
            >
              <div className="flex items-start gap-5">
                <div className={iconStyles} aria-hidden="true">
                  {card.icon}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-100 group-hover:text-cyan-200">
                    {card.title}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {card.description}
                  </p>
                </div>
              </div>
              <span className="mt-auto pt-5 text-sm font-semibold text-cyan-300">
                {card.count}
              </span>
            </a>
          ))}
        </section>
      </div>
    </main>
  );
}
