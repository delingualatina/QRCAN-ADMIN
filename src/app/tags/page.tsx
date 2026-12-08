"use client";

import { useEffect, useState, FormEvent } from "react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, API_URL, type QRTagItem } from "@/lib/api";

export default function AdminTagsPage() {
  const [tags, setTags] = useState<QRTagItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [batchCount, setBatchCount] = useState(10);
  const [batchPrefix, setBatchPrefix] = useState("QRC");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  async function loadTags(status = statusFilter) {
    try {
      const res = await adminApi.listTags(status, "");
      setTags(res.tags);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando chapas QR");
    }
  }

  useEffect(() => {
    loadTags(statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  async function handleBatchCreate(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      await adminApi.createTagsBatch(batchCount, batchPrefix.trim().toUpperCase() || "MDQ");
      await loadTags(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error generando lote");
    } finally {
      setCreating(false);
    }
  }

  async function toggleStatus(tag: QRTagItem) {
    const next = tag.status === "disabled" ? "unclaimed" : "disabled";
    try {
      await adminApi.updateTagStatus(tag.id, next);
      await loadTags(statusFilter);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando chapa");
    }
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-atlantic-navy">
            Inventario y Lotes de Chapas QR
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Generá lotes de códigos QR en blanco para grabar en collares/chapas y vender en pet shops.
          </p>
        </div>

        {/* Batch Generator Card */}
        <form
          onSubmit={handleBatchCreate}
          className="bg-white border border-light-outline-variant rounded-lg p-5 flex flex-wrap items-end gap-4"
        >
          <div className="flex flex-col gap-1">
            <label htmlFor="batch-prefix" className="text-xs font-semibold">
              Prefijo
            </label>
            <input
              id="batch-prefix"
              type="text"
              maxLength={4}
              value={batchPrefix}
              onChange={(e) => setBatchPrefix(e.target.value.toUpperCase())}
              className="w-28 min-h-[48px] px-3.5 rounded-md border border-light-outline-variant font-code uppercase"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="batch-count" className="text-xs font-semibold">
              Cantidad (1-200)
            </label>
            <input
              id="batch-count"
              type="number"
              min={1}
              max={200}
              value={batchCount}
              onChange={(e) => setBatchCount(Number(e.target.value))}
              className="w-32 min-h-[48px] px-3.5 rounded-md border border-light-outline-variant"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="min-h-[48px] px-5 rounded-md bg-atlantic-navy text-white font-semibold text-sm hover:bg-light-primary disabled:opacity-60"
          >
            {creating ? "Generando..." : "Generar lote de QR"}
          </button>
        </form>

        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2">
          {[
            { value: "", label: "Todas" },
            { value: "unclaimed", label: "Sin activar" },
            { value: "active", label: "Activas" },
            { value: "disabled", label: "Deshabilitadas" },
          ].map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold border transition-colors ${
                statusFilter === f.value
                  ? "bg-atlantic-navy text-white border-atlantic-navy"
                  : "bg-white text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && (
          <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
            {error}
          </p>
        )}

        <div className="bg-white border border-light-outline-variant rounded-lg overflow-hidden">
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Listado de chapas QR">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Código</th>
                  <th className="py-3.5 px-4 font-semibold">Estado</th>
                  <th className="py-3.5 px-4 font-semibold">Mascota</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tags.map((t) => (
                  <tr key={t.id} className="border-b border-light-outline-variant/60">
                    <th scope="row" className="py-3 px-4 font-code text-atlantic-navy">
                      {t.code}
                    </th>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          t.status === "active"
                            ? "bg-light-safe-container text-light-on-safe-container"
                            : t.status === "unclaimed"
                            ? "bg-light-surface-container text-atlantic-navy"
                            : "bg-light-surface-variant text-light-on-surface-variant"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">{t.pet_name || "—"}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={`${API_URL}/api/v1/public/tags/${t.code}/qr.3mf`}
                          download={`QRCan-${t.code}.3mf`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-warm-amber text-light-on-secondary-container text-xs font-semibold hover:bg-light-secondary-container"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            view_in_ar
                          </span>
                          <span>3D (.3mf)</span>
                        </a>
                        <a
                          href={`${API_URL}/api/v1/public/tags/${t.code}/qr.png`}
                          download={`QRCan-${t.code}.png`}
                          className="px-3 py-1.5 rounded-md bg-light-surface-container text-atlantic-navy text-xs font-semibold"
                        >
                          PNG
                        </a>
                        <button
                          type="button"
                          onClick={() => toggleStatus(t)}
                          className="px-3 py-1.5 rounded-md border border-light-outline-variant text-xs font-semibold"
                        >
                          {t.status === "disabled" ? "Reactivar" : "Suspender"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {tags.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-light-on-surface-variant">
                      No hay chapas para este filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
