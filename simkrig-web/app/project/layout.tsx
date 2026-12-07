import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import LeaderHeader from "@/components/leader/LeaderHeader";
import AdminHeader from "@/components/admin/AdminHeader";

export default async function ProjectLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {profile.role === "leader" && profile.is_active ? <LeaderHeader /> : null}
      {profile.role === "admin" && profile.is_active ? <AdminHeader /> : null}
      {children}
    </div>
  );
}
