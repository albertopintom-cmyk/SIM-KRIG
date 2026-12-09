"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getApiErrorMessage } from "@/lib/api/errors";
import AssetTypeSelect from "@/components/projects/AssetTypeSelect";

export type LeaderProject = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  createdAt: string;
  lastActivityAt: string | null;
};

export default function LeaderProjectManager({ projects }: { projects: LeaderProject[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function startEditing(project: LeaderProject) {
    setEditingId(project.id);
    setName(project.name);
    setDescription(project.description ?? "");
    setMessage(null);
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
  }

  async function readError(response: Response, fallback: string) {
    const result: unknown = await response.json();
    return getApiErrorMessage(result, fallback);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingId) return;

    setPendingId(editingId ?? "create");
    setMessage(null);
    setError(null);

    try {
      const payload: Record<string, string> = { name, description };
      if (!editingId) {
        const assetTypeId = new FormData(event.currentTarget).get("assetTypeId");
        if (typeof assetTypeId !== "string" || !assetTypeId) {
          throw new Error("Selecciona un tipo de activo.");
        }
        payload.assetTypeId = assetTypeId;
      }
      const response = await fetch(
        editingId ? `/api/admin/projects/${editingId}` : "/api/projects",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (!response.ok) {
        throw new Error(await readError(response, "No se pudo guardar el proyecto."));
      }
      setMessage(editingId ? "Proyecto actualizado." : "Proyecto creado.");
      resetForm();
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo guardar el proyecto.");
    } finally {
      setPendingId(null);
    }
  }

  async function setProjectStatus(project: LeaderProject, status: "active" | "inactive") {
    setPendingId(project.id);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        throw new Error(await readError(response, "No se pudo cambiar el estado del proyecto."));
      }
      setMessage(status === "active" ? "Proyecto activado." : "Proyecto desactivado.");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cambiar el estado del proyecto.");
    } finally {
      setPendingId(null);
    }
  }

  function formatDate(value: string | null) {
    if (!value) return "Sin actividad registrada";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Sin actividad" : date.toLocaleString("es-CL");
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
        <h2 className="text-xl font-semibold">{editingId ? "Editar proyecto" : "Nuevo proyecto"}</h2>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Nombre del proyecto
            <input
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100"
              maxLength={editingId ? 100 : 120}
              minLength={editingId ? undefined : 3}
              onChange={(event) => setName(event.target.value)}
              required
              value={name}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-slate-300">
            Descripción
            <textarea
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100"
              maxLength={editingId ? 1000 : 2000}
              minLength={editingId ? undefined : 10}
              onChange={(event) => setDescription(event.target.value)}
              required={!editingId}
              rows={3}
              value={description}
            />
          </label>
          {!editingId && <AssetTypeSelect />}
          {message && <p className="text-sm text-emerald-300" role="status">{message}</p>}
          {error && <p className="text-sm text-red-300" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-3">
            <button
              className="rounded-lg bg-cyan-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50"
              disabled={pendingId !== null}
              type="submit"
            >
              {pendingId ? "Guardando…" : editingId ? "Guardar cambios" : "Crear proyecto"}
            </button>
            {editingId && (
              <button
                className="rounded-lg border border-slate-700 px-5 py-3 text-slate-300"
                onClick={resetForm}
                type="button"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm text-slate-200">
            <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Descripción</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Fecha creación</th>
                <th className="px-4 py-3">Última actividad</th>
                <th className="px-4 py-3">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((project) => (
                <tr key={project.id} className="border-t border-slate-800 align-top">
                  <td className="px-4 py-4 font-medium text-slate-100">{project.name}</td>
                  <td className="max-w-sm px-4 py-4 text-slate-400">{project.description || "Sin descripción"}</td>
                  <td className="px-4 py-4">
                    <span className={`rounded-full px-2 py-1 text-xs ${project.status === "active" ? "bg-emerald-500/10 text-emerald-200" : "bg-amber-500/10 text-amber-200"}`}>
                      {project.status === "active" ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-400">{new Date(project.createdAt).toLocaleString("es-CL")}</td>
                  <td className="px-4 py-4 text-slate-400">{formatDate(project.lastActivityAt)}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-3">
                      <Link className="text-cyan-300 hover:underline" href={`/project/${project.id}`}>
                        Abrir
                      </Link>
                      <button className="text-cyan-300 hover:underline" onClick={() => startEditing(project)} type="button">
                        Editar
                      </button>
                      <button
                        className="text-amber-300 hover:underline disabled:opacity-50"
                        disabled={pendingId !== null}
                        onClick={() => void setProjectStatus(project, project.status === "active" ? "inactive" : "active")}
                        type="button"
                      >
                        {project.status === "active" ? "Desactivar" : "Activar"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {projects.length === 0 && (
                <tr>
                  <td className="px-4 py-8 text-center text-slate-400" colSpan={6}>No hay proyectos propios.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
