"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { adminApi, API_URL, type AdminOrder, type ShippingSettings } from "@/lib/api";

const ORDER_STATUSES = [
  { value: "pending_payment", label: "Pendiente de pago" },
  { value: "paid", label: "Pagado" },
  { value: "printing_3d", label: "En impresión 3D" },
  { value: "packed", label: "Empaquetado (x2 chapas)" },
  { value: "shipped", label: "Despachado / En camino" },
  { value: "delivered", label: "Entregado" },
  { value: "cancelled", label: "Cancelado" },
];

function formatARS(n: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(n);
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [settings, setSettings] = useState<ShippingSettings | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function loadAll() {
    try {
      const [ordRes, shipRes] = await Promise.all([
        adminApi.listOrders(),
        adminApi.getShippingSettings(),
      ]);
      setOrders(ordRes.orders);
      setSettings(shipRes);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error cargando pedidos");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    setSettingsSaved(false);
    setError("");
    try {
      const updated = await adminApi.updateShippingSettings(settings);
      setSettings(updated);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error guardando tarifas");
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveOrder(order: AdminOrder) {
    setSavingOrderId(order.id);
    setError("");
    try {
      const updated = await adminApi.updateOrder(order.id, {
        status: order.status,
        tracking_code: order.tracking_code,
        tracking_carrier: order.tracking_carrier,
      });
      setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error actualizando pedido");
    } finally {
      setSavingOrderId(null);
    }
  }

  function updateLocalOrder(id: string, patch: Partial<AdminOrder>) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }

  return (
    <AdminShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-atlantic-navy">
            Pedidos, Envíos y Tarifas
          </h1>
          <p className="text-sm text-light-on-surface-variant">
            Configurá el precio del pack (\$20.000), tarifa por kilómetro / envío nacional y actualizá el estado de cada viaje.
          </p>
        </div>

        {error && (
          <p role="alert" className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md text-sm">
            {error}
          </p>
        )}

        {/* Shipping & Pricing Settings */}
        {settings && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-lg font-bold text-atlantic-navy">
                Configuración de precios y envío por km
              </h2>
              {settingsSaved && (
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-light-safe-container text-light-on-safe-container">
                  ✓ Tarifas actualizadas
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Precio Pack x2 (ARS)</label>
                <input
                  type="number"
                  value={settings.pack_price_ars}
                  onChange={(e) => setSettings({ ...settings, pack_price_ars: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Envío local base (ARS)</label>
                <input
                  type="number"
                  value={settings.local_base_fee_ars}
                  onChange={(e) => setSettings({ ...settings, local_base_fee_ars: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Valor por KM (ARS/km)</label>
                <input
                  type="number"
                  value={settings.local_per_km_fee_ars}
                  onChange={(e) => setSettings({ ...settings, local_per_km_fee_ars: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Radio local máx. (km)</label>
                <input
                  type="number"
                  value={settings.local_max_km}
                  onChange={(e) => setSettings({ ...settings, local_max_km: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Envío nacional fijo (ARS)</label>
                <input
                  type="number"
                  value={settings.national_flat_fee_ars}
                  onChange={(e) => setSettings({ ...settings, national_flat_fee_ars: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Envío gratis desde (ARS)</label>
                <input
                  type="number"
                  value={settings.free_shipping_min_ars}
                  onChange={(e) => setSettings({ ...settings, free_shipping_min_ars: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold">Desc. 2do+ pack (%)</label>
                <input
                  type="number"
                  value={settings.second_pack_discount_pct}
                  onChange={(e) => setSettings({ ...settings, second_pack_discount_pct: Number(e.target.value) })}
                  className="min-h-[42px] px-3 rounded-md border border-light-outline-variant"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="w-full min-h-[42px] rounded-md bg-atlantic-navy text-white font-semibold text-sm hover:bg-light-primary disabled:opacity-60"
                >
                  {savingSettings ? "Guardando..." : "Guardar tarifas"}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Orders List */}
        <section className="flex flex-col gap-4">
          <h2 className="font-headline text-lg font-bold text-atlantic-navy">
            Órdenes recibidas ({orders.length})
          </h2>

          {orders.length === 0 ? (
            <div className="bg-white border border-light-outline-variant rounded-xl p-10 text-center text-light-on-surface-variant">
              Todavía no hay pedidos registrados desde la tienda web (/comprar).
            </div>
          ) : (
            orders.map((order) => (
              <article
                key={order.id}
                className="bg-white border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-code font-bold text-atlantic-navy text-base">
                        {order.order_number}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-light-surface-container text-atlantic-navy">
                        {formatARS(order.total_ars)}
                      </span>
                      {order.mp_status && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-light-safe-container text-light-on-safe-container">
                          MP: {order.mp_status}
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold mt-1">
                      {order.customer_name} · {order.customer_phone} · {order.customer_email}
                    </div>
                    <div className="text-xs text-light-on-surface-variant mt-0.5">
                      Envío ({order.shipping_method}
                      {order.distance_km > 0 ? ` · ${order.distance_km} km` : ""}):{" "}
                      <strong>
                        {order.shipping_address}, {order.shipping_city}, {order.shipping_province} (CP {order.shipping_postal_code})
                      </strong>
                      {order.shipping_notes ? ` — ${order.shipping_notes}` : ""}
                    </div>
                  </div>
                </div>

                {/* Items to 3D print (each item = 2 physical tags: main + backup copy) */}
                <div className="flex flex-col gap-2">
                  {order.items.map((item) => {
                    const qs = new URLSearchParams({
                      style: item.tag_style,
                      color: item.tag_qr_color,
                      frame_color: item.tag_frame_color,
                      size_mm: String(item.tag_size_mm),
                      name: item.back_name,
                      phone: item.back_phone,
                      show_code: "true",
                    }).toString();

                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-lg bg-light-surface border border-light-outline-variant flex flex-wrap items-center justify-between gap-3 text-sm"
                      >
                        <div>
                          <strong>
                            {item.pet_name} (Imprimir x{item.quantity_tags} chapas)
                          </strong>
                          <div className="text-xs text-light-on-surface-variant">
                            QR <span className="font-code font-bold text-atlantic-navy">{item.qr_code}</span> ·
                            Estilo: {item.tag_style} · {item.tag_size_mm} mm · Marco #{item.tag_frame_color} · QR #{item.tag_qr_color}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <a
                            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(item.qr_code)}/qr.3mf?${qs}`}
                            download={`QRCan-${item.qr_code}-${item.tag_style}-${item.tag_size_mm}mm.3mf`}
                            className="px-3 py-1.5 rounded-md bg-warm-amber text-light-on-secondary-container text-xs font-bold"
                          >
                            Descargar .3mf listo
                          </a>
                          <Link
                            href={`/studio/${encodeURIComponent(item.qr_code)}?from=pets`}
                            className="px-3 py-1.5 rounded-md border border-light-outline-variant bg-white text-atlantic-navy text-xs font-semibold"
                          >
                            Estudio 3D
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Status & Tracking Editor */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-light-outline-variant">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-light-on-surface-variant">Estado del viaje</label>
                    <select
                      value={order.status}
                      onChange={(e) => updateLocalOrder(order.id, { status: e.target.value })}
                      className="min-h-[40px] px-3 rounded-md border border-light-outline-variant bg-white text-sm"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st.value} value={st.value}>{st.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-light-on-surface-variant">Transporte</label>
                    <input
                      value={order.tracking_carrier}
                      onChange={(e) => updateLocalOrder(order.id, { tracking_carrier: e.target.value })}
                      placeholder="Correo Argentino / Andreani / Cadete"
                      className="min-h-[40px] px-3 rounded-md border border-light-outline-variant text-sm"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-light-on-surface-variant">Código de seguimiento</label>
                    <input
                      value={order.tracking_code}
                      onChange={(e) => updateLocalOrder(order.id, { tracking_code: e.target.value })}
                      placeholder="Ej: AR123456789"
                      className="min-h-[40px] px-3 rounded-md border border-light-outline-variant font-code text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      disabled={savingOrderId === order.id}
                      onClick={() => handleSaveOrder(order)}
                      className="w-full min-h-[40px] rounded-md bg-atlantic-navy text-white font-semibold text-xs hover:bg-light-primary disabled:opacity-60"
                    >
                      {savingOrderId === order.id ? "Guardando..." : "Guardar y avisar por mail"}
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </AdminShell>
  );
}
