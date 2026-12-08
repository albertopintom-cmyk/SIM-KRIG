import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import LeaderHeader from "@/components/leader/LeaderHeader";
import AdminHeader from "@/components/admin/AdminHeader";
import UserHeader from "@/components/auth/UserHeader";

export default async function ProjectLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }

  const projectHeader =
    profile.role === "admin" ? (
      <AdminHeader />
    ) : profile.role === "leader" ? (
      <LeaderHeader />
    ) : profile.role === "user" ? (
      <UserHeader />
    ) : null;

  return (
    <div className="project-workspace min-h-screen bg-slate-950 text-slate-100">
      <style>{`body > header { display: none !important; }`}</style>
      {projectHeader}
      {children}
    </div>
  );
}
