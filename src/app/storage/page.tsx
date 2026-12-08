"use client";

import { useEffect, useState, ChangeEvent } from "react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type StorageOverview } from "@/lib/api";

function formatBytes(bytes: number): string {
  if (!bytes) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminStoragePage() {
  const [data, setData] = useState<StorageOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [copiedUrl, setCopiedUrl] = useState("");

  async function loadStorage() {
    setLoading(true);
    try {
      const res = await adminApi.listStorage();
      setData(res);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando almacenamiento");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStorage();
  }, []);

  async function handleUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await adminApi.uploadPetPhoto(file);
      await loadStorage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error subiendo imagen");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(name: string) {
    if (!confirm(`¿Eliminar la imagen "${name}" del almacenamiento?`)) return;
    try {
      await adminApi.deleteStorageFile(name);
      await loadStorage();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar la imagen");
    }
  }

  function handleCopy(url: string) {
    navigator.clipboard?.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(""), 2000);
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-atlantic-navy">
              Almacenamiento (Storage)
            </h1>
            <p className="text-sm text-light-on-surface-variant">
              Administrá las fotos de mascotas subidas al sistema y verificá la conexión con Supabase Storage.
            </p>
          </div>

          <label className="cursor-pointer inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-atlantic-navy text-white font-semibold text-sm hover:bg-light-primary transition-colors">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              cloud_upload
            </span>
            <span>{uploading ? "Subiendo..." : "Subir imagen"}</span>
            <input type="file" accept="image/*" onChange={handleUpload} className="sr-only" disabled={uploading} />
          </label>
        </div>

        {/* Provider Status Banner */}
        {data && (
          <section
            className={`rounded-lg p-4 border flex items-start gap-3 ${
              data.provider === "supabase"
                ? "bg-light-safe-container/40 border-light-safe/40 text-light-on-safe-container"
                : "bg-light-secondary-container/40 border-warm-amber text-light-on-secondary-container"
            }`}
          >
            <span className="material-symbols-outlined text-[24px] shrink-0 mt-0.5" aria-hidden="true">
              {data.provider === "supabase" ? "cloud_done" : "warning"}
            </span>
            <div className="text-sm flex flex-col gap-1">
              {data.provider === "supabase" ? (
                <>
                  <strong>Conectado a Supabase Storage (Bucket: {data.bucket})</strong>
                  <span>
                    Las imágenes son persistentes. Asegurate de que el bucket <code>{data.bucket}</code> tenga activado <strong>Public bucket</strong> en Supabase para que se vean en Web y Admin.
                  </span>
                </>
              ) : (
                <>
                  <strong>Usando disco local efímero ({data.bucket}) — ¡Atención en Render!</strong>
                  <span>
                    En Render el disco local se borra en cada reinicio o deploy, por eso las fotos dejan de verse. Configurá <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_KEY</code> y <code>SUPABASE_STORAGE_BUCKET=pet-photos</code> (con Public bucket activado en Supabase Storage) en Render Environment.
                  </span>
                </>
              )}
            </div>
          </section>
        )}

        {error && (
          <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
            {error}
          </p>
        )}

        {/* Files Grid */}
        {loading ? (
          <div className="py-12 text-center text-light-on-surface-variant">Cargando archivos...</div>
        ) : data && data.files.length === 0 ? (
          <div className="bg-white border border-light-outline-variant rounded-lg p-12 text-center text-light-on-surface-variant">
            No hay imágenes guardadas todavía. Usá «Subir imagen» o cargá una mascota con foto.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {data?.files.map((f) => (
              <article
                key={f.name}
                className="bg-white border border-light-outline-variant rounded-lg overflow-hidden flex flex-col"
              >
                <div className="aspect-square bg-light-surface-container-low relative overflow-hidden">
                  <img
                    src={f.url}
                    alt={f.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-3 flex flex-col gap-2">
                  <div className="text-xs font-code truncate text-light-on-surface" title={f.name}>
                    {f.name}
                  </div>
                  <div className="text-[11px] text-light-on-surface-variant">
                    {formatBytes(f.size)}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(f.url)}
                      className="flex-1 min-h-[36px] px-2.5 rounded-md bg-light-surface-container text-atlantic-navy text-xs font-semibold hover:bg-light-surface-container-high"
                    >
                      {copiedUrl === f.url ? "¡Copiada!" : "Copiar URL"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(f.name)}
                      aria-label={`Eliminar ${f.name}`}
                      className="min-h-[36px] w-9 rounded-md border border-light-outline-variant text-light-error hover:bg-light-error-container inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
