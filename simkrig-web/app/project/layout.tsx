import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth/getCurrentProfile";
import LeaderHeader from "@/components/leader/LeaderHeader";
import AdminHeader from "@/components/admin/AdminHeader";
import UserHeader from "@/components/auth/UserHeader";

export default async function ProjectLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}>) {
  const profile = await getCurrentProfile();
  if (!profile) {
    redirect("/login");
  }

  const { id } = await params;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {profile.role === "leader" && profile.is_active ? <LeaderHeader /> : null}
      {profile.role === "admin" && profile.is_active ? <AdminHeader /> : null}
      {profile.role === "user" && profile.is_active ? <UserHeader projectId={id} /> : null}
      {children}
    </div>
  );
}
