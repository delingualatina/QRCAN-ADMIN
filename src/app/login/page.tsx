"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { loginAdmin } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await loginAdmin(email.trim(), password);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 bg-light-surface">
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 sm:p-8 flex flex-col gap-6">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-20 h-20 rounded-full bg-light-surface-container-low border border-light-outline-variant p-2 flex items-center justify-center">
            <img src="/logo.svg" alt="QRCan" className="w-16 h-16 object-contain" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-atlantic-navy">QRCan Admin</h1>
            <p className="text-sm text-light-on-surface-variant">
              Ingresá con tu cuenta de administrador para gestionar chapas QR y mascotas.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="admin-email" className="text-xs font-semibold text-light-on-surface">
              Correo electrónico <span aria-hidden="true">*</span>
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@qrcan.app"
              className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white text-light-on-surface"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label htmlFor="admin-password" className="text-xs font-semibold text-light-on-surface">
                Contraseña <span aria-hidden="true">*</span>
              </label>
              <button
                type="button"
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
                className="text-xs font-semibold text-atlantic-navy underline underline-offset-2"
              >
                {showPassword ? "Ocultar" : "Mostrar"}
              </button>
            </div>
            <input
              id="admin-password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white text-light-on-surface"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-light-on-error-container bg-light-error-container px-4 py-3 rounded-md">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-md bg-atlantic-navy text-white font-semibold hover:bg-light-primary transition-colors disabled:opacity-60"
          >
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>
      </div>
    </main>
  );
}
