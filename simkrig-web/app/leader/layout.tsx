import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import SignOutButton from "@/components/auth/SignOutButton";

export default async function LeaderLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }
  if (profile.role !== "leader" || !profile.is_active) {
    redirect("/");
  }

  const links = [
    { label: "Usuarios", href: "/leader/users" },
    { label: "Proyectos", href: "/leader#proyectos" },
    { label: "Avance", href: "/leader#avance" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950 px-6 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap items-center gap-2" aria-label="Panel Leader">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <Link
            href="/leader"
            className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200"
          >
            Panel Leader
          </Link>
          <SignOutButton />
        </div>
      </header>
      {children}
    </div>
  );
}
