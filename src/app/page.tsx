"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, type AdminOverview } from "@/lib/api";

export default function AdminOverviewPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    adminApi
      .getOverview()
      .then(setOverview)
      .catch((err) => setError(err instanceof Error ? err.message : "Error cargando métricas"));
  }, []);

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-atlantic-navy">
              Resumen del sistema
            </h1>
            <p className="text-sm text-light-on-surface-variant">
              Estado en tiempo real de chapas QR, mascotas registradas y alertas de rescate GPS.
            </p>
          </div>
          <Link
            href="/pets"
            className="inline-flex items-center gap-2 min-h-[48px] px-5 py-2.5 rounded-md bg-atlantic-navy text-white font-semibold text-sm hover:bg-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add_circle
            </span>
            <span>Crear QR + Mascota</span>
          </Link>
        </div>

        {error && (
          <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
            {error}
          </p>
        )}

        {/* KPI Cards */}
        <section aria-label="Métricas principales" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Mascotas perdidas"
            value={overview?.lost_pets ?? "—"}
            icon="campaign"
            tone="amber"
          />
          <KpiCard
            label="Chapas activas"
            value={overview?.active_tags ?? "—"}
            icon="verified"
            tone="safe"
          />
          <KpiCard
            label="Chapas sin activar"
            value={overview?.unclaimed_tags ?? "—"}
            icon="qr_code_2"
            tone="navy"
          />
          <KpiCard
            label="Alertas GPS registradas"
            value={overview?.total_sightings ?? "—"}
            icon="location_on"
            tone="navy"
          />
        </section>

        {/* Recent GPS Sightings */}
        <section className="bg-white border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-lg font-bold text-light-on-surface">
              Últimos escaneos y alertas GPS
            </h2>
            <Link href="/sightings" className="text-sm font-semibold text-atlantic-navy underline">
              Ver todos
            </Link>
          </div>

          <div className="table-wrapper" tabIndex={0} role="region" aria-label="Últimas alertas GPS">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-light-outline-variant text-light-on-surface-variant">
                  <th className="py-3 pr-4 font-semibold">Mascota</th>
                  <th className="py-3 px-4 font-semibold">Código QR</th>
                  <th className="py-3 px-4 font-semibold">Coordenadas (Lat, Lng)</th>
                  <th className="py-3 px-4 font-semibold">Notificaciones</th>
                  <th className="py-3 pl-4 font-semibold">Rescate</th>
                </tr>
              </thead>
              <tbody>
                {overview && overview.recent_sightings.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-light-on-surface-variant">
                      Todavía no hay alertas ni avistamientos registrados.
                    </td>
                  </tr>
                )}
                {overview?.recent_sightings.map((s) => (
                  <tr key={s.id} className="border-b border-light-outline-variant/60">
                    <th scope="row" className="py-3 pr-4 font-semibold text-light-on-surface">
                      {s.pet_name}
                    </th>
                    <td className="py-3 px-4 font-code text-atlantic-navy">{s.qr_code}</td>
                    <td className="py-3 px-4 font-code text-xs tabular-nums">
                      {s.latitude.toFixed(6)}, {s.longitude.toFixed(6)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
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
                    <td className="py-3 pl-4">
                      <a
                        href={s.maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-atlantic-navy font-semibold underline"
                      >
                        <span>Google Maps</span>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          open_in_new
                        </span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}

function KpiCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number | string;
  icon: string;
  tone: "amber" | "safe" | "navy";
}) {
  const badgeStyle =
    tone === "amber"
      ? "bg-warm-amber text-light-on-secondary-container"
      : tone === "safe"
      ? "bg-light-safe-container text-light-on-safe-container"
      : "bg-light-surface-container text-atlantic-navy";

  return (
    <article className="bg-white border border-light-outline-variant rounded-lg p-5 flex items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-light-on-surface-variant">{label}</span>
        <span className="font-display text-3xl font-bold text-light-on-surface tabular-nums">
          {value}
        </span>
      </div>
      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${badgeStyle}`}>
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
          {icon}
        </span>
      </div>
    </article>
  );
}
