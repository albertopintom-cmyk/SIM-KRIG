"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type LeaderUser = {
  id: string;
  username: string;
  displayName: string;
  isActive: boolean;
  createdAt: string;
  assignedProjectCount: number;
  assignedProjects: { id: string; name: string }[];
};

export type LeaderProjectOption = {
  id: string;
  name: string;
};

export default function LeaderUserManager({ users, projects }: { users: LeaderUser[]; projects: LeaderProjectOption[] }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [projectDrafts, setProjectDrafts] = useState<Record<string, string>>({});

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPendingId("create");
    setMessage(null);
    setError(null);
    setTemporaryPassword(null);

    try {
      const response = await fetch("/api/leader/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName, username }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
            ? result.error
            : "No se pudo crear el usuario.",
        );
      }

      const password = typeof result === "object" && result !== null && "temporaryPassword" in result
        ? String(result.temporaryPassword)
        : null;
      setTemporaryPassword(password);
      setDisplayName("");
      setUsername("");
      setMessage("Usuario creado correctamente.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo crear el usuario.");
    } finally {
      setPendingId(null);
    }
  }

  async function assignProject(userId: string) {
    const projectId = projectDrafts[userId] ?? "";
    if (!projectId) {
      setError("Selecciona un proyecto propio.");
      return;
    }

    setPendingId(userId);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch(`/api/leader/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "assign-project", projectId }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
            ? result.error
            : "No se pudo asignar el proyecto.",
        );
      }
      setProjectDrafts((previous) => ({ ...previous, [userId]: "" }));
      setMessage("Proyecto asignado correctamente.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo asignar el proyecto.");
    } finally {
      setPendingId(null);
    }
  }

  async function removeAssignment(userId: string, projectId: string) {
    setPendingId(userId);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch(`/api/leader/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove-project", projectId }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
            ? result.error
            : "No se pudo quitar la asignación.",
        );
      }
      setMessage("Proyecto quitado del usuario.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo quitar la asignación.");
    } finally {
      setPendingId(null);
    }
  }

  async function runAction(userId: string, action: "activate" | "deactivate" | "reset-password") {
    setPendingId(userId);
    setMessage(null);
    setError(null);
    setTemporaryPassword(null);

    try {
      const response = await fetch(`/api/leader/users/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
            ? result.error
            : "No se pudo completar la acción.",
        );
      }

      if (action === "reset-password") {
        const password = typeof result === "object" && result !== null && "temporaryPassword" in result
          ? String(result.temporaryPassword)
          : null;
        setTemporaryPassword(password);
        setMessage("Contraseña restablecida.");
      } else {
        setMessage(action === "activate" ? "Usuario activado." : "Usuario desactivado.");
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
        <form className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={createUser}>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Nombre visible
            <input
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 focus:border-cyan-400 focus:outline-none"
              maxLength={100}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              value={displayName}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Username
            <input
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 focus:border-cyan-400 focus:outline-none"
              maxLength={64}
              onChange={(event) => setUsername(event.target.value.toLowerCase())}
              pattern="[a-z0-9_]{3,64}"
              required
              value={username}
            />
          </label>
          <button
            className="rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-60"
            disabled={pendingId !== null}
            type="submit"
          >
            {pendingId === "create" ? "Creando..." : "Crear usuario"}
          </button>
        </form>
      </section>

      {message && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">{message}</p>}
      {error && <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200" role="alert">{error}</p>}
      {temporaryPassword && (
        <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
          Contraseña temporal: <strong className="break-all font-mono">{temporaryPassword}</strong>
        </p>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm text-slate-200">
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Username</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Proyectos asignados</th>
                <th className="px-4 py-3">Fecha creación</th>
                <th className="px-4 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => {
                const assignedProjectCount =
                  Number.isSafeInteger(user.assignedProjectCount) && user.assignedProjectCount >= 0
                    ? user.assignedProjectCount
                    : 0;
                return (
                <tr key={user.id} className="border-t border-slate-800">
                  <td className="px-4 py-4">{user.displayName}</td>
                  <td className="px-4 py-4 font-mono text-slate-300">{user.username}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-2 py-1 text-xs ${user.isActive ? "bg-emerald-500/10 text-emerald-200" : "bg-amber-500/10 text-amber-200"}`}>
                      {user.isActive ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="min-w-64 px-4 py-4">
                    {assignedProjectCount > 0 ? (
                      <details className="mb-3 text-xs">
                        <summary className="cursor-pointer text-slate-300">
                          {assignedProjectCount} proyecto{assignedProjectCount === 1 ? "" : "s"} asignado{assignedProjectCount === 1 ? "" : "s"}
                        </summary>
                        <ul className="mt-2 space-y-2 pl-4 text-slate-400">
                          {Array.isArray(user.assignedProjects)
                            ? user.assignedProjects.map((project, index) => {
                                const projectId = typeof project?.id === "string" ? project.id : null;
                                return (
                                  <li key={projectId ?? `project-${index}`} className="flex items-center justify-between gap-2">
                                    <span>
                                      {typeof project?.name === "string" ? project.name : "Proyecto sin nombre"}
                                    </span>
                                    <button
                                      className="rounded border border-red-500/70 px-2 py-1 text-red-200 disabled:opacity-50"
                                      disabled={pendingId !== null || projectId === null}
                                      onClick={() => {
                                        if (projectId) {
                                          void removeAssignment(user.id, projectId);
                                        }
                                      }}
                                      type="button"
                                    >
                                      Quitar
                                    </button>
                                  </li>
                                );
                              })
                            : []}
                        </ul>
                      </details>
                    ) : (
                      <p className="mb-3 text-xs text-slate-400">Sin proyectos asignados</p>
                    )}
                    <select
                      className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-xs text-slate-100"
                      disabled={pendingId !== null}
                      onChange={(event) => setProjectDrafts((previous) => ({ ...previous, [user.id]: event.target.value }))}
                      value={projectDrafts[user.id] ?? ""}
                      aria-label={`Seleccionar proyecto para agregar a ${user.username}`}
                    >
                      <option value="">Seleccionar proyecto para agregar</option>
                      {projects.map((project) => (
                        <option
                          key={project.id}
                          value={project.id}
                          disabled={
                            Array.isArray(user.assignedProjects) &&
                            user.assignedProjects.some((assigned) => assigned?.id === project.id)
                          }
                        >
                          {typeof project?.name === "string" ? project.name : "Proyecto sin nombre"}
                        </option>
                      ))}
                    </select>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        className="rounded-md border border-cyan-500 px-2 py-1 text-xs text-cyan-200 disabled:opacity-50"
                        disabled={pendingId !== null}
                        onClick={() => void assignProject(user.id)}
                        type="button"
                      >
                        Agregar proyecto
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-slate-400">
                    {new Date(user.createdAt).toLocaleString("es-CL", {
                      timeZone: "America/Santiago",
                    })}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="rounded-md border border-amber-500 px-2 py-2 text-xs text-amber-200 disabled:opacity-50"
                        disabled={pendingId !== null}
                        onClick={() => void runAction(user.id, user.isActive ? "deactivate" : "activate")}
                        type="button"
                      >
                        {user.isActive ? "Desactivar" : "Activar"}
                      </button>
                      <button
                        className="rounded-md border border-cyan-500 px-2 py-2 text-xs text-cyan-200 disabled:opacity-50"
                        disabled={pendingId !== null || !user.isActive}
                        onClick={() => void runAction(user.id, "reset-password")}
                        type="button"
                      >
                        Restablecer contraseña
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td className="px-4 py-8 text-center text-slate-400" colSpan={6}>
                    No hay usuarios propios creados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
