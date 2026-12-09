"use client";

import { useEffect, useState } from "react";
import { getApiErrorMessage } from "@/lib/api/errors";

type AssetTypeOption = {
  id: string;
  name: string;
};

function isAssetTypeOption(value: unknown): value is AssetTypeOption {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

export default function AssetTypeSelect() {
  const [assetTypes, setAssetTypes] = useState<AssetTypeOption[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAssetTypes() {
      try {
        const response = await fetch("/api/catalog/asset-types", {
          signal: controller.signal,
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          throw new Error(
            getApiErrorMessage(result, "No se pudieron cargar los tipos de activo."),
          );
        }
        if (
          typeof result !== "object" ||
          result === null ||
          !("data" in result) ||
          !Array.isArray(result.data) ||
          !result.data.every(isAssetTypeOption)
        ) {
          throw new Error("La respuesta del catálogo no es válida.");
        }
        setAssetTypes(result.data);
      } catch (reason) {
        if (!controller.signal.aborted) {
          setError(
            reason instanceof Error
              ? reason.message
              : "No se pudieron cargar los tipos de activo.",
          );
        }
      }
    }

    void loadAssetTypes();
    return () => controller.abort();
  }, []);

  return (
    <label className="flex flex-col gap-2 text-sm text-slate-300">
      Tipo de activo
      <select
        className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-3"
        name="assetTypeId"
        required
      >
        <option disabled value="">
          Selecciona un tipo de activo
        </option>
        {assetTypes.map((assetType) => (
          <option key={assetType.id} value={assetType.id}>
            {assetType.name}
          </option>
        ))}
      </select>
      {error && (
        <span className="text-sm text-red-300" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}
