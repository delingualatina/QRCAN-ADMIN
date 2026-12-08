"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearAdminToken, getAdminToken } from "@/lib/api";

const NAV_ITEMS = [
  { href: "/", label: "Resumen", icon: "dashboard" },
  { href: "/orders", label: "Pedidos", icon: "local_shipping" },
  { href: "/pets", label: "Mascotas y QR", icon: "pets" },
  { href: "/tags", label: "Lotes QR", icon: "qr_code_2" },
  { href: "/sightings", label: "Alertas GPS", icon: "location_on" },
  { href: "/storage", label: "Storage", icon: "cloud_upload" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (!token) {
      router.replace("/login");
    } else {
      setChecked(true);
    }
  }, [router]);

  function handleLogout() {
    clearAdminToken();
    router.replace("/login");
  }

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <p className="font-body text-light-on-surface-variant">Verificando sesión...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      <header className="bg-atlantic-navy text-white border-b border-light-primary sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white p-1 flex items-center justify-center shrink-0">
              <img src="/logo.svg" alt="QRCan" className="w-8 h-8 object-contain" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="font-headline font-bold text-base">QRCan Admin</span>
              <span className="text-xs text-light-on-primary-container">Argentina</span>
            </div>
          </div>

          <nav aria-label="Navegación de administración" className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-semibold transition-colors ${
                    active
                      ? "bg-warm-amber text-light-on-secondary-container"
                      : "text-light-on-primary-container hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-semibold text-light-on-primary-container hover:bg-white/10 hover:text-white transition-colors min-h-[40px]"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>Salir</span>
          </button>
        </div>

        {/* Mobile Nav */}
        <nav
          aria-label="Navegación móvil"
          className="md:hidden border-t border-white/10 px-2 py-2 grid grid-cols-6 gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md text-xs font-semibold ${
                  active ? "bg-warm-amber text-light-on-secondary-container" : "text-light-on-primary-container"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
