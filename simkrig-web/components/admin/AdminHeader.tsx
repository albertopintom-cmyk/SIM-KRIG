import Link from "next/link";
import SignOutButton from "@/components/auth/SignOutButton";

const linkStyle =
  "rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-cyan-400 hover:text-cyan-200";

export default function AdminHeader() {
  const links = [
    { label: "Usuarios", href: "/admin/users" },
    { label: "Leaders", href: "/admin/groups" },
    { label: "Proyectos", href: "/admin/projects" },
    { label: "Avance", href: "/admin/progress" },
  ];

  return (
    <header className="border-b border-slate-800 bg-slate-950 px-6 py-3">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap items-center gap-2" aria-label="Administración">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={linkStyle}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin" className={linkStyle}>Panel Admin</Link>
          <SignOutButton />
        </div>
      </div>
    </header>
  );
}
