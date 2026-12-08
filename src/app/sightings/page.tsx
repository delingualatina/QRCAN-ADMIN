"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type SightingItem } from "@/lib/api";

export default function AdminSightingsPage() {
  const [sightings, setSightings] = useState<SightingItem[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .listSightings()
      .then((res) => setSightings(res.sightings))
      .catch((err) => setError(err instanceof Error ? err.message : "Error cargando alertas GPS"));
  }, []);

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-atlantic-navy">
            Alertas GPS y Avistamientos
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Historial completo de coordenadas exactas (latitud/longitud) enviadas a dueños por email y push.
          </p>
        </div>

        {error && (
          <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
            {error}
          </p>
        )}

        <div className="bg-white border border-light-outline-variant rounded-lg overflow-hidden">
          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Tabla de alertas GPS">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="py-3.5 px-4 font-semibold">Mascota</th>
                  <th className="py-3.5 px-4 font-semibold">Origen</th>
                  <th className="py-3.5 px-4 font-semibold">Latitud (Y) / Longitud (X)</th>
                  <th className="py-3.5 px-4 font-semibold">Mensaje / Teléfono</th>
                  <th className="py-3.5 px-4 font-semibold">Alertas enviadas</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Mapa</th>
                </tr>
              </thead>
              <tbody>
                {sightings.map((s) => (
                  <tr key={s.id} className="border-b border-light-outline-variant/60">
                    <th scope="row" className="py-3.5 px-4">
                      <div className="font-semibold text-light-on-surface">{s.pet_name}</div>
                      <div className="font-code text-xs text-atlantic-navy">{s.qr_code}</div>
                    </th>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-light-surface-container text-atlantic-navy">
                        {s.source === "scan" ? "Escaneo QR" : "Formulario"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-code text-xs tabular-nums">
                      <div>Lat: {s.latitude.toFixed(6)}</div>
                      <div>Lng: {s.longitude.toFixed(6)}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="text-light-on-surface">{s.message || s.address_label || "—"}</div>
                      {s.reporter_phone && (
                        <div className="text-xs text-light-on-surface-variant">{s.reporter_phone}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            s.notified_email
                              ? "bg-light-safe-container text-light-on-safe-container"
                              : "bg-light-surface-variant text-light-on-surface-variant"
                          }`}
                        >
                          Email
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            s.notified_push
                              ? "bg-light-safe-container text-light-on-safe-container"
                              : "bg-light-surface-variant text-light-on-surface-variant"
                          }`}
                        >
                          Push
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <a
                        href={s.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-warm-amber text-light-on-secondary-container text-xs font-semibold"
                      >
                        <span>Ver mapa</span>
                      </a>
                    </td>
                  </tr>
                ))}
                {sightings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-light-on-surface-variant">
                      No hay avistamientos registrados todavía.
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
