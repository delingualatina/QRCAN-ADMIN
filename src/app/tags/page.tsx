"use client";

import { useEffect, useState, FormEvent } from "react";
import { AdminShell } from "@/components/AdminShell";
import { Tag3DStudioModal } from "@/components/Tag3DStudioModal";
import { adminApi, type QRTagItem } from "@/lib/api";

export default function AdminTagsPage() {
  const [tags, setTags] = useState<QRTagItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [batchCount, setBatchCount] = useState(10);
  const [batchPrefix, setBatchPrefix] = useState("QRC");
  const [creating, setCreating] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipStyle, setZipStyle] = useState("round");
  const [zipSizeMM, setZipSizeMM] = useState(28);
  const [error, setError] = useState("");
  const [studioTag, setStudioTag] = useState<QRTagItem | null>(null);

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

  async function handleBatchZipDownload() {
    if (tags.length === 0) return;
    setDownloadingZip(true);
    setError("");
    try {
      const codes = tags.slice(0, 50).map((t) => t.code);
      await adminApi.downloadBatch3MFZip({
        codes,
        style: zipStyle,
        color: "000000",
        frame_color: "FFFFFF",
        size_mm: zipSizeMM,
        qr_scale: 1.0,
        show_code: true,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error descargando ZIP de 3MF");
    } finally {
      setDownloadingZip(false);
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

        {/* Batch 3MF ZIP Export Bar */}
        <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-4 flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label htmlFor="zip-style" className="text-xs font-semibold">
                Estilo para lote ZIP (.3mf)
              </label>
              <select
                id="zip-style"
                value={zipStyle}
                onChange={(e) => setZipStyle(e.target.value)}
                className="min-h-[44px] px-3 rounded-md border border-light-outline-variant bg-white text-sm"
              >
                <option value="round">Medalla Redonda</option>
                <option value="square">Chapa Cuadrada</option>
                <option value="paw">Pata de perro</option>
                <option value="bone">Huesito</option>
                <option value="cat">Gato</option>
                <option value="dog">Perro</option>
                <option value="bow">Moño</option>
                <option value="house">Casita</option>
                <option value="qr_only">Solo QR (Sin marco)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="zip-size" className="text-xs font-semibold">
                Talle de mascota
              </label>
              <select
                id="zip-size"
                value={zipSizeMM}
                onChange={(e) => setZipSizeMM(Number(e.target.value))}
                className="min-h-[44px] px-3 rounded-md border border-light-outline-variant bg-white text-sm"
              >
                <option value={24}>Gato / Mini (24 mm)</option>
                <option value={28}>Chico / Salchicha (28 mm)</option>
                <option value={34}>Perro Mediano (34 mm)</option>
                <option value={42}>Perro Grande (42 mm)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={downloadingZip || tags.length === 0}
            onClick={handleBatchZipDownload}
            className="min-h-[44px] px-5 rounded-md bg-warm-amber text-light-on-secondary-container font-semibold text-sm inline-flex items-center gap-2 hover:bg-light-secondary-container disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              folder_zip
            </span>
            <span>
              {downloadingZip
                ? "Armando ZIP..."
                : `Descargar lote .3mf en ZIP (${Math.min(tags.length, 50)})`}
            </span>
          </button>
        </section>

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
                        <button
                          type="button"
                          onClick={() => setStudioTag(t)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-warm-amber text-light-on-secondary-container text-xs font-semibold hover:bg-light-secondary-container"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            view_in_ar
                          </span>
                          <span>Preview 3D / Descargar</span>
                        </button>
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
      <Tag3DStudioModal
        code={studioTag?.code ?? null}
        petName={studioTag?.pet_name || undefined}
        onClose={() => setStudioTag(null)}
      />
    </AdminShell>
  );
}
