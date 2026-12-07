"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export type AdminUser = {
  id: string;
  username: string;
  displayName: string | null;
  role: "admin" | "leader" | "user";
  isActive: boolean;
  createdAt: string;
  createdBy: string | null;
  createdByName: string | null;
  createdUserCount: number | null;
  ownedProjectCount: number | null;
};

type RoleFilter = "all" | "admin" | "leader" | "user";

export default function AdminUserManager({ users }: { users: AdminUser[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState<"admin" | "leader" | "user">("user");
  const [drafts, setDrafts] = useState<Record<string, { displayName: string; username: string; role: "admin" | "leader" | "user" }>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filteredUsers = useMemo(
    () => filter === "all" ? users : users.filter((user) => user.role === filter),
    [filter, users],
  );

  async function readError(response: Response, fallback: string) {
    const result: unknown = await response.json();
    return typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
      ? result.error
      : fallback;
  }

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPendingId("create");
    setMessage(null);
    setError(null);
    setTemporaryPassword(null);

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, username, role }),
      });
      if (!response.ok) throw new Error(await readError(response, "No se pudo crear el usuario."));

      const result: unknown = await response.json();
      const password = typeof result === "object" && result !== null && "temporaryPassword" in result
        ? String(result.temporaryPassword)
        : null;
      setTemporaryPassword(password);
      setDisplayName("");
      setUsername("");
      setRole("user");
      setMessage("Usuario creado correctamente.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo crear el usuario.");
    } finally {
      setPendingId(null);
    }
  }

  async function runAction(userId: string, action: "edit" | "activate" | "deactivate" | "reset-password") {
    setPendingId(userId);
    setMessage(null);
    setError(null);
    setTemporaryPassword(null);

    const target = users.find((user) => user.id === userId);
    const draft = drafts[userId];
    const body: Record<string, unknown> = { action };
    if (action === "edit" && target) {
      body.displayName = draft?.displayName ?? target.displayName ?? target.username;
      body.username = draft?.username ?? target.username;
      body.role = draft?.role ?? target.role;
    }

    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(await readError(response, "No se pudo completar la acción."));

      if (action === "reset-password") {
        const result: unknown = await response.json();
        setTemporaryPassword(typeof result === "object" && result !== null && "temporaryPassword" in result
          ? String(result.temporaryPassword)
          : null);
        setMessage("Contraseña restablecida.");
      } else {
        setMessage(action === "edit" ? "Usuario actualizado." : action === "activate" ? "Usuario activado." : "Usuario desactivado.");
      }
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo completar la acción.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-xl font-semibold">Crear usuario</h2>
        <form className="mt-5 grid gap-4 md:grid-cols-3 md:items-end" onSubmit={createUser}>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Nombre visible
            <input className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100" maxLength={100} onChange={(event) => setDisplayName(event.target.value)} required value={displayName} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Username
            <input className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 font-mono text-slate-100" maxLength={64} onChange={(event) => setUsername(event.target.value.toLowerCase())} pattern="[a-z0-9_]{3,64}" required value={username} />
          </label>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Rol
            <select className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100" onChange={(event) => setRole(event.target.value as "admin" | "leader" | "user")} value={role}>
              <option value="admin">Admin</option>
              <option value="leader">Leader</option>
              <option value="user">User</option>
            </select>
          </label>
          <button className="rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 md:col-span-3" disabled={pendingId !== null} type="submit">
            {pendingId === "create" ? "Creando..." : "Crear usuario"}
          </button>
        </form>
      </section>

      <div className="flex flex-wrap gap-2">
        {(["all", "admin", "leader", "user"] as RoleFilter[]).map((value) => (
          <button key={value} className={`rounded-md border px-3 py-2 text-sm ${filter === value ? "border-cyan-500 bg-cyan-500/10 text-cyan-200" : "border-slate-700 text-slate-300"}`} onClick={() => setFilter(value)} type="button">
            {value === "all" ? "Todos" : value === "admin" ? "Admin" : value === "leader" ? "Leader" : "User"}
          </button>
        ))}
      </div>

      {message && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{message}</p>}
      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200" role="alert">{error}</p>}
      {temporaryPassword && <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">Contraseña temporal: <strong className="break-all font-mono">{temporaryPassword}</strong></p>}

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-200">
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3">Fecha creación</th>
                <th className="px-4 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const draft = drafts[user.id];
                return (
                  <tr key={user.id} className="border-t border-slate-800 align-top">
                    <td className="px-4 py-4"><input className="w-36 rounded-md border border-slate-700 bg-slate-950 px-2 py-2 font-mono text-xs" onChange={(event) => setDrafts((previous) => ({ ...previous, [user.id]: { displayName: draft?.displayName ?? user.displayName ?? user.username, username: event.target.value, role: draft?.role ?? user.role } }))} value={draft?.username ?? user.username} /></td>
                    <td className="px-4 py-4"><input className="w-36 rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-xs" onChange={(event) => setDrafts((previous) => ({ ...previous, [user.id]: { displayName: event.target.value, username: draft?.username ?? user.username, role: draft?.role ?? user.role } }))} value={draft?.displayName ?? user.displayName ?? user.username} /></td>
                    <td className="px-4 py-4"><select className="rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-xs" onChange={(event) => setDrafts((previous) => ({ ...previous, [user.id]: { displayName: draft?.displayName ?? user.displayName ?? user.username, username: draft?.username ?? user.username, role: event.target.value as "admin" | "leader" | "user" } }))} value={draft?.role ?? user.role}><option value="admin">Admin</option><option value="leader">Leader</option><option value="user">User</option></select></td>
                    <td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-xs ${user.isActive ? "bg-emerald-500/10 text-emerald-200" : "bg-amber-500/10 text-amber-200"}`}>{user.isActive ? "Activo" : "Inactivo"}</span></td>
                    <td className="px-4 py-4 text-slate-300">{user.createdByName ?? "Sistema"}{user.role === "leader" && <div className="mt-1 text-xs text-slate-500">{user.createdUserCount ?? 0} usuarios · {user.ownedProjectCount ?? 0} proyectos</div>}</td>
                    <td className="px-4 py-4 text-slate-400">{new Date(user.createdAt).toLocaleString("es-CL")}</td>
                    <td className="px-4 py-4"><details className="relative"><summary className="cursor-pointer list-none whitespace-nowrap rounded-md border border-cyan-500 px-3 py-2 text-xs text-cyan-200">Acciones ▼</summary><div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-slate-700 bg-slate-950 p-1 shadow-xl"><button className="block w-full rounded-md px-3 py-2 text-left text-xs text-cyan-200 hover:bg-slate-800 disabled:opacity-50" disabled={pendingId !== null} onClick={() => void runAction(user.id, "edit")} type="button">Editar usuario</button><button className="block w-full rounded-md px-3 py-2 text-left text-xs text-amber-200 hover:bg-slate-800 disabled:opacity-50" disabled={pendingId !== null} onClick={() => void runAction(user.id, user.isActive ? "deactivate" : "activate")} type="button">{user.isActive ? "Desactivar" : "Activar"}</button><button className="block w-full rounded-md px-3 py-2 text-left text-xs text-cyan-200 hover:bg-slate-800 disabled:opacity-50" disabled={pendingId !== null || !user.isActive} onClick={() => void runAction(user.id, "reset-password")} type="button">Restablecer contraseña</button></div></details></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
