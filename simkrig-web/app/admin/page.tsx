import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";

const iconStyles =
  "grid h-12 w-12 place-items-center rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-lg font-bold text-cyan-300";

export default async function AdminDashboardPage() {
  await connection();

  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "admin" || !profile.is_active) {
    redirect("/");
  }

  const cards = [
    {
      title: "Administración de Usuarios",
      description: "Gestiona usuarios y permisos de acceso a SIM-KRIG.",
      icon: "U",
      href: "/admin/users",
    },
    {
      title: "Administración de Leaders",
      description: "Crea, edita y administra Leaders y sus proyectos.",
      icon: "L",
      href: "/admin/groups",
    },
    {
      title: "Administración de Proyectos",
      description: "Supervisa, crea y administra los proyectos de la plataforma.",
      icon: "P",
      href: "/admin/projects",
    },
    {
      title: "Avance y Seguimiento",
      description: "Consulta el estado de actividad y avance de los proyectos.",
      icon: "A",
      href: "/admin/progress",
    },
  ];

  return (
    <main className="min-h-[calc(100vh-64px)] bg-slate-950 px-6 py-12 text-slate-100 sm:py-16">
      <div className="mx-auto max-w-6xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
          Administración
        </p>
        <h1 className="mt-3 text-3xl font-bold">Panel administrativo</h1>
        <p className="mt-3 max-w-2xl text-slate-400">
          Accede a los módulos de gestión y seguimiento de SIM-KRIG.
        </p>

        <section className="mt-10 grid gap-5 sm:grid-cols-2" aria-label="Módulos administrativos">
          {cards.map((card) =>
            card.href ? (
              <Link
                key={card.title}
                href={card.href}
                className="group flex min-h-40 items-start gap-5 rounded-lg border border-slate-800 bg-slate-900 p-6 transition hover:border-cyan-400/60 hover:bg-slate-900/90"
              >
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
                  <span className="mt-4 block text-sm font-semibold text-cyan-300">
                    Abrir módulo
                  </span>
                </div>
              </Link>
            ) : (
              <div
                key={card.title}
                className="flex min-h-40 items-start gap-5 rounded-lg border border-slate-800/70 bg-slate-900/60 p-6"
                aria-label={`${card.title}, próximamente`}
              >
                <div className="grid h-12 w-12 place-items-center rounded-lg border border-slate-700 bg-slate-950 text-lg font-bold text-slate-400" aria-hidden="true">
                  {card.icon}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-xl font-semibold text-slate-300">
                      {card.title}
                    </h2>
                    <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-200">
                      Próximamente
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    {card.description}
                  </p>
                </div>
              </div>
            ),
          )}
        </section>
      </div>
    </main>
  );
}
