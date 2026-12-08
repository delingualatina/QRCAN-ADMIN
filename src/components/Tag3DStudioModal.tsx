"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { API_URL, PUBLIC_WEB_URL } from "@/lib/api";

export type Tag3DStyle = "round" | "square" | "bone" | "qr_only";

interface Tag3DStudioModalProps {
  code: string | null;
  petName?: string;
  onClose: () => void;
}

const STYLE_OPTIONS: { id: Tag3DStyle; label: string; dims: string }[] = [
  { id: "round", label: "Medalla Redonda", dims: "Ø 40 × 3.2 mm" },
  { id: "square", label: "Chapa Cuadrada", dims: "34 × 34 × 3.2 mm" },
  { id: "bone", label: "Huesito", dims: "54 × 30 × 3.2 mm" },
  { id: "qr_only", label: "Solo QR (Sin marco)", dims: "28 × 28 × 1.0 mm" },
];

const QR_COLOR_PRESETS = [
  { hex: "#000000", label: "Negro" },
  { hex: "#0F2B46", label: "Azul Marino" },
  { hex: "#BA1A1A", label: "Rojo" },
  { hex: "#006D30", label: "Verde" },
  { hex: "#D97706", label: "Ámbar" },
];

export function Tag3DStudioModal({ code, petName, onClose }: Tag3DStudioModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qrSourceRef = useRef<HTMLDivElement>(null);

  const [style, setStyle] = useState<Tag3DStyle>("round");
  const [qrColor, setQrColor] = useState("#000000");
  const [rotY, setRotY] = useState(-0.42);
  const [rotX, setRotX] = useState(0.58);
  const [autoSpin, setAutoSpin] = useState(true);
  const [dragging, setDragging] = useState(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const [qrMatrix, setQrMatrix] = useState<boolean[][]>([]);

  const targetUrl = code ? `${PUBLIC_WEB_URL}/c/${code}` : "";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (code) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [code]);

  // Sample the hidden QRCodeCanvas into a crisp boolean matrix
  useEffect(() => {
    if (!code) return;
    const timer = setTimeout(() => {
      const qrCanvas = qrSourceRef.current?.querySelector("canvas");
      if (!qrCanvas) return;
      const ctx = qrCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      const size = qrCanvas.width;
      const img = ctx.getImageData(0, 0, size, size).data;

      // Sample onto a clean 29x29 grid for fast, crisp 3D preview extrusion
      const grid = 29;
      const mat: boolean[][] = [];
      for (let r = 0; r < grid; r++) {
        const row: boolean[] = [];
        const py = Math.floor(((r + 0.5) / grid) * size);
        for (let c = 0; c < grid; c++) {
          const px = Math.floor(((c + 0.5) / grid) * size);
          const idx = (py * size + px) * 4;
          const luminance = img[idx] * 0.299 + img[idx + 1] * 0.587 + img[idx + 2] * 0.114;
          row.push(luminance < 128);
        }
        mat.push(row);
      }
      setQrMatrix(mat);
    }, 60);
    return () => clearTimeout(timer);
  }, [code]);

  // Gentle auto-turntable animation
  useEffect(() => {
    if (!code || !autoSpin || dragging) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = (now - prev) / 1000;
      prev = now;
      setRotY((y) => y + dt * 0.45);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [code, autoSpin, dragging]);

  // Draw interactive 3D tag preview on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !code) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle studio gradient background
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#E7EEFF");
    bg.addColorStop(1, "#F8FAFC");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const scale = style === "bone" ? 5.2 : 5.8;
    const cx = w / 2;
    const cy = h / 2 + 10;

    const project = (x: number, y: number, z: number) => {
      // Rotate around Y then X
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const persp = 260 / (260 - z2);
      return { x: cx + x1 * scale * persp, y: cy - y2 * scale * persp, z: z2 };
    };

    // Build 2D base silhouette points (in mm centered at 0,0)
    const getOutline = (st: Tag3DStyle): [number, number][] => {
      const pts: [number, number][] = [];
      if (st === "round") {
        const segs = 40;
        for (let i = 0; i < segs; i++) {
          const a = (2 * Math.PI * i) / segs;
          pts.push([20 * Math.cos(a), 20 * Math.sin(a)]);
        }
      } else if (st === "bone") {
        // Clean bone contour
        const lobes: [number, number, number, number, number][] = [
          [17, 6.5, 8.2, -0.35 * Math.PI, 0.78 * Math.PI],
          [-17, 6.5, 8.2, 0.22 * Math.PI, 1.35 * Math.PI],
          [-17, -6.5, 8.2, 0.65 * Math.PI, 1.78 * Math.PI],
          [17, -6.5, 8.2, 1.22 * Math.PI, 2.35 * Math.PI],
        ];
        for (const [lx, ly, lr, a0, a1] of lobes) {
          const steps = 10;
          for (let i = 0; i <= steps; i++) {
            const a = a0 + ((a1 - a0) * i) / steps;
            pts.push([lx + lr * Math.cos(a), ly + lr * Math.sin(a)]);
          }
        }
      } else {
        // Rounded square 34x34
        const half = 17;
        const r = 3;
        const corners: [number, number, number, number][] = [
          [half - r, half - r, 0, Math.PI / 2],
          [-half + r, half - r, Math.PI / 2, Math.PI],
          [-half + r, -half + r, Math.PI, 1.5 * Math.PI],
          [half - r, -half + r, 1.5 * Math.PI, 2 * Math.PI],
        ];
        for (const [kx, ky, a0, a1] of corners) {
          for (let i = 0; i <= 5; i++) {
            const a = a0 + ((a1 - a0) * i) / 5;
            pts.push([kx + r * Math.cos(a), ky + r * Math.sin(a)]);
          }
        }
      }
      return pts;
    };

    const drawExtrudedPoly = (
      pts: [number, number][],
      zBot: number,
      zTop: number,
      topColor: string,
      sideColor: string,
      strokeColor: string
    ) => {
      // Draw bottom shadow
      const botProj = pts.map(([x, y]) => project(x, y, zBot));
      const topProj = pts.map(([x, y]) => project(x, y, zTop));

      // Side walls
      ctx.fillStyle = sideColor;
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 0.6;
      for (let i = 0; i < pts.length; i++) {
        const n = (i + 1) % pts.length;
        ctx.beginPath();
        ctx.moveTo(botProj[i].x, botProj[i].y);
        ctx.lineTo(botProj[n].x, botProj[n].y);
        ctx.lineTo(topProj[n].x, topProj[n].y);
        ctx.lineTo(topProj[i].x, topProj[i].y);
        ctx.closePath();
        ctx.fill();
      }

      // Top face
      ctx.fillStyle = topColor;
      ctx.beginPath();
      topProj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    };

    // Draw base + top keyring loop only when not qr_only
    if (style !== "qr_only") {
      const loopY = style === "round" ? 22.6 : style === "bone" ? 14.8 : 19.6;
      const outerLoop: [number, number][] = [];
      const innerLoop: [number, number][] = [];
      for (let i = 0; i < 24; i++) {
        const a = (2 * Math.PI * i) / 24;
        outerLoop.push([5.0 * Math.cos(a), loopY + 5.0 * Math.sin(a)]);
        innerLoop.push([2.4 * Math.cos(a), loopY + 2.4 * Math.sin(a)]);
      }
      drawExtrudedPoly(outerLoop, -1.2, 1.2, "#FFFFFF", "#CBD5E1", "#94A3B8");
      // Punch hole visually
      const holeProj = innerLoop.map(([x, y]) => project(x, y, 1.25));
      ctx.fillStyle = "#E7EEFF";
      ctx.beginPath();
      holeProj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw main base plate
      const outline = getOutline(style);
      drawExtrudedPoly(outline, -1.2, 1.2, "#FFFFFF", "#CBD5E1", "#94A3B8");
    }

    // Draw raised QR relief modules on +Z face
    const frontNormalZ = cosX * cosY;
    if (qrMatrix.length > 0 && (style === "qr_only" || frontNormalZ > -0.1)) {
      const n = qrMatrix.length;
      const qrSize = style === "round" ? 22.5 : style === "bone" ? 19.5 : style === "qr_only" ? 28.0 : 26.5;
      const cell = qrSize / n;
      const half = qrSize / 2;
      const zBottom = style === "qr_only" ? -0.5 : 1.2;
      const zTop = style === "qr_only" ? 0.5 : 2.0;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!qrMatrix[r][c]) continue;
          const x0 = -half + c * cell;
          const x1 = x0 + cell;
          const y1 = half - r * cell;
          const y0 = y1 - cell;

          const p0 = project(x0, y0, zTop);
          const p1 = project(x1, y0, zTop);
          const p2 = project(x1, y1, zTop);
          const p3 = project(x0, y1, zTop);

          // Extruded side shadow
          const b0 = project(x0, y0, zBottom);
          const b1 = project(x1, y0, zBottom);
          ctx.fillStyle = "#1E293B";
          ctx.beginPath();
          ctx.moveTo(b0.x, b0.y);
          ctx.lineTo(b1.x, b1.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p0.x, p0.y);
          ctx.closePath();
          ctx.fill();

          // Top QR relief square in chosen color
          ctx.fillStyle = qrColor;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.lineTo(p3.x, p3.y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }, [code, style, qrColor, rotX, rotY, qrMatrix]);

  if (!code) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="studio-3d-title"
      className="w-full max-w-2xl rounded-xl p-0 border border-light-outline-variant bg-white text-light-on-surface shadow-xl overflow-hidden"
    >
      {/* Hidden QR source for sampling matrix */}
      <div ref={qrSourceRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas value={targetUrl} size={174} level="M" includeMargin={false} />
      </div>

      {/* Header */}
      <div className="p-5 border-b border-light-outline-variant flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-warm-amber text-light-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              view_in_ar
            </span>
          </div>
          <div>
            <h1 id="studio-3d-title" className="font-headline text-lg font-bold text-atlantic-navy">
              Vista previa 3D y descargas {petName ? `· ${petName}` : ""}
            </h1>
            <p className="text-xs text-light-on-surface-variant font-code">
              {code} · {targetUrl}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar vista previa 3D"
          className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <div className="p-5 flex flex-col gap-4">
        {/* Style selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStyle(opt.id)}
              className={`p-2.5 rounded-lg border text-left transition-colors ${
                style === opt.id
                  ? "bg-atlantic-navy text-white border-atlantic-navy"
                  : "bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low"
              }`}
            >
              <div className="text-xs font-bold">{opt.label}</div>
              <div className="text-[11px] opacity-80">{opt.dims}</div>
            </button>
          ))}
        </div>

        {/* QR Color selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 rounded-lg bg-light-surface border border-light-outline-variant">
          <span className="text-xs font-semibold text-light-on-surface">Color del QR:</span>
          <div className="flex flex-wrap items-center gap-2">
            {QR_COLOR_PRESETS.map((preset) => (
              <button
                key={preset.hex}
                type="button"
                onClick={() => setQrColor(preset.hex)}
                aria-label={preset.label}
                title={preset.label}
                className={`w-7 h-7 rounded-full border-2 transition-transform ${
                  qrColor.toLowerCase() === preset.hex.toLowerCase()
                    ? "border-warm-amber scale-110"
                    : "border-light-outline-variant"
                }`}
                style={{ backgroundColor: preset.hex }}
              />
            ))}
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-atlantic-navy cursor-pointer pl-1">
              <span>Otro:</span>
              <input
                type="color"
                value={qrColor}
                onChange={(e) => setQrColor(e.target.value)}
                aria-label="Elegir color personalizado para el QR"
                className="w-7 h-7 rounded cursor-pointer border border-light-outline-variant p-0"
              />
            </label>
          </div>
        </div>

        {/* Interactive 3D Canvas */}
        <div className="relative rounded-xl overflow-hidden border border-light-outline-variant">
          <canvas
            ref={canvasRef}
            width={600}
            height={320}
            onPointerDown={(e) => {
              setDragging(true);
              setAutoSpin(false);
              lastPointer.current = { x: e.clientX, y: e.clientY };
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!dragging) return;
              const dx = e.clientX - lastPointer.current.x;
              const dy = e.clientY - lastPointer.current.y;
              lastPointer.current = { x: e.clientX, y: e.clientY };
              setRotY((v) => v + dx * 0.012);
              setRotX((v) => Math.max(-1.1, Math.min(1.2, v + dy * 0.012)));
            }}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            className="w-full h-[270px] sm:h-[300px] cursor-grab active:cursor-grabbing touch-none block"
          />
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            <span className="px-2.5 py-1 rounded-full bg-white/90 border border-light-outline-variant text-[11px] font-semibold text-atlantic-navy">
              Arrastrá para rotar en 3D · Base 2.4 mm + Relieve QR 0.8 mm
            </span>
            <button
              type="button"
              onClick={() => {
                setRotX(0.58);
                setRotY(-0.42);
                setAutoSpin((v) => !v);
              }}
              className="pointer-events-auto px-2.5 py-1 rounded-full bg-atlantic-navy text-white text-[11px] font-semibold"
            >
              {autoSpin ? "Pausar giro" : "Girar 3D"}
            </button>
          </div>
        </div>

        {/* Multi-format Downloads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.3mf?style=${style}&color=${qrColor.replace("#", "")}`}
            download={`QRCan-${code}-${style}.3mf`}
            className="min-h-[48px] px-4 rounded-md bg-warm-amber text-light-on-secondary-container font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-secondary-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              view_in_ar
            </span>
            <span>
              {style === "qr_only" ? "Descargar 3MF (Solo QR)" : "Descargar 3MF (3D Dual-Color)"}
            </span>
          </a>

          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.stl?style=${style}`}
            download={`QRCan-${code}-${style}.stl`}
            className="min-h-[48px] px-4 rounded-md bg-atlantic-navy text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              deployed_code
            </span>
            <span>Descargar STL (3D Universal)</span>
          </a>

          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.svg?style=${style}&color=${qrColor.replace("#", "")}`}
            download={`QRCan-${code}-${style}.svg`}
            className="min-h-[44px] px-4 rounded-md border border-light-outline-variant bg-white text-atlantic-navy font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              draw
            </span>
            <span>Descargar SVG (Láser / UV)</span>
          </a>

          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.png`}
            download={`QRCan-${code}.png`}
            className="min-h-[44px] px-4 rounded-md border border-light-outline-variant bg-white text-atlantic-navy font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              image
            </span>
            <span>Descargar PNG (Imagen)</span>
          </a>
        </div>
      </div>
    </dialog>
  );
}
