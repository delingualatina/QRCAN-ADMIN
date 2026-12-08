"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { API_URL, PUBLIC_WEB_URL } from "@/lib/api";

export type Tag3DStyle = "round" | "square" | "bone" | "cat" | "dog" | "paw" | "bow" | "house" | "qr_only";

interface Tag3DStudioModalProps {
  code: string | null;
  petName?: string;
  petPhone?: string;
  onClose: () => void;
}

const STYLE_OPTIONS: { id: Tag3DStyle; label: string; dims: string }[] = [
  { id: "round", label: "Redonda", dims: "Ø 42 mm" },
  { id: "square", label: "Cuadrada", dims: "36×36 mm" },
  { id: "bone", label: "Huesito", dims: "56×32 mm" },
  { id: "cat", label: "Gato", dims: "Orejas gato" },
  { id: "dog", label: "Perro", dims: "Orejas perro" },
  { id: "paw", label: "Pata", dims: "Huella perro" },
  { id: "bow", label: "Moño", dims: "Corbatín" },
  { id: "house", label: "Casita", dims: "Techo casa" },
  { id: "qr_only", label: "Solo QR", dims: "Sin marco" },
];

const QR_COLOR_PRESETS = [
  { hex: "#000000", label: "Negro" },
  { hex: "#0F2B46", label: "Azul Marino" },
  { hex: "#BA1A1A", label: "Rojo" },
  { hex: "#006D30", label: "Verde" },
  { hex: "#D97706", label: "Ámbar" },
];

const FRAME_COLOR_PRESETS = [
  { hex: "#FFFFFF", label: "Blanco" },
  { hex: "#F59E0B", label: "Ámbar" },
  { hex: "#0F2B46", label: "Azul Marino" },
  { hex: "#EC4899", label: "Rosa" },
  { hex: "#0EA5E9", label: "Celeste" },
  { hex: "#10B981", label: "Verde" },
  { hex: "#1E293B", label: "Negro Mate" },
];

export function Tag3DStudioModal({ code, petName, petPhone, onClose }: Tag3DStudioModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qrSourceRef = useRef<HTMLDivElement>(null);

  const [style, setStyle] = useState<Tag3DStyle>("round");
  const [qrColor, setQrColor] = useState("#000000");
  const [frameColor, setFrameColor] = useState("#FFFFFF");
  const [sizeMM, setSizeMM] = useState(28);
  const [qrScale, setQrScale] = useState(1.0);
  const [showCode, setShowCode] = useState(true);
  const [backName, setBackName] = useState(petName || "");
  const [backPhone, setBackPhone] = useState(petPhone || "");

  const [rotY, setRotY] = useState(-0.35);
  const [rotX, setRotX] = useState(0.45);
  const [autoSpin, setAutoSpin] = useState(false);
  const [dragging, setDragging] = useState(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const [qrMatrix, setQrMatrix] = useState<boolean[][]>([]);

  const targetUrl = code ? `${PUBLIC_WEB_URL}/c/${code}` : "";

  useEffect(() => {
    setBackName(petName || "");
    setBackPhone(petPhone || "");
  }, [code, petName, petPhone]);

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

  useEffect(() => {
    if (!code || !autoSpin || dragging) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      const dt = (now - prev) / 1000;
      prev = now;
      setRotY((y) => y + dt * 0.55);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [code, autoSpin, dragging]);

  // Render interactive 3D tag preview (front QR + small code AND back name/phone)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !code) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#E7EEFF");
    bg.addColorStop(1, "#F8FAFC");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const isShowingBack = cosY < 0;

    const scale = style === "bone" || style === "bow" || style === "dog" || style === "paw" ? 4.6 : 5.4;
    const cx = w / 2;
    const cy = h / 2 + 10;

    const project = (x: number, y: number, z: number) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const persp = 260 / (260 - z2);
      return { x: cx + x1 * scale * persp, y: cy - y2 * scale * persp, z: z2 };
    };

    const circlePts = (ox: number, oy: number, r: number, segs = 36): [number, number][] =>
      Array.from({ length: segs }, (_, i) => {
        const a = (2 * Math.PI * i) / segs;
        return [ox + r * Math.cos(a), oy + r * Math.sin(a)];
      });

    const ellipsePts = (
      ox: number,
      oy: number,
      rx: number,
      ry: number,
      rot: number,
      segs = 24
    ): [number, number][] => {
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      return Array.from({ length: segs }, (_, i) => {
        const a = (2 * Math.PI * i) / segs;
        const lx = rx * Math.cos(a);
        const ly = ry * Math.sin(a);
        return [ox + lx * cr - ly * sr, oy + lx * sr + ly * cr];
      });
    };

    const drawExtrudedPoly = (
      pts: [number, number][],
      zBot: number,
      zTop: number,
      topColor: string,
      sideColor: string,
      strokeColor: string
    ) => {
      const botProj = pts.map(([x, y]) => project(x, y, zBot));
      const topProj = pts.map(([x, y]) => project(x, y, zTop));

      ctx.fillStyle = sideColor;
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

      const faceProj = isShowingBack ? botProj : topProj;
      ctx.fillStyle = topColor;
      ctx.beginPath();
      faceProj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.0;
      ctx.stroke();
    };

    const getStylePolygons = (st: Tag3DStyle): [number, number][][] => {
      switch (st) {
        case "round":
          return [circlePts(0, 0, 21, 44)];
        case "cat":
          return [
            [
              [-15.5, 9],
              [-5.5, 16.5],
              [-14.5, 25],
            ],
            [
              [5.5, 16.5],
              [15.5, 9],
              [14.5, 25],
            ],
            circlePts(0, 0, 20, 44),
          ];
        case "dog":
          return [
            ellipsePts(-19.5, -2, 6.2, 12.5, 0.25, 24),
            ellipsePts(19.5, -2, 6.2, 12.5, -0.25, 24),
            circlePts(0, 0, 20, 44),
          ];
        case "bone":
          return [
            circlePts(-18, -7, 9, 24),
            circlePts(-18, 7, 9, 24),
            circlePts(18, -7, 9, 24),
            circlePts(18, 7, 9, 24),
            [
              [-18, -13],
              [18, -13],
              [18, 13],
              [-18, 13],
            ],
          ];
        case "bow":
          return [
            [
              [-26, -13.5],
              [-3, -7.5],
              [-3, 7.5],
              [-26, 13.5],
            ],
            [
              [3, -7.5],
              [26, -13.5],
              [26, 13.5],
              [3, 7.5],
            ],
            [
              [-13, -14],
              [13, -14],
              [13, 14],
              [-13, 14],
            ],
          ];
        case "paw":
          return [
            ellipsePts(-16.5, 13, 6.2, 7.6, 0.35, 22),
            ellipsePts(-6, 20.5, 6.0, 7.8, 0.12, 22),
            ellipsePts(6, 20.5, 6.0, 7.8, -0.12, 22),
            ellipsePts(16.5, 13, 6.2, 7.6, -0.35, 22),
            ellipsePts(0, 0, 19.5, 17.5, 0, 40),
          ];
        case "house":
          return [
            [
              [-20, 9.5],
              [20, 9.5],
              [0, 25.5],
            ],
            [
              [-17, -17.5],
              [17, -17.5],
              [17, 10.5],
              [-17, 10.5],
            ],
          ];
        default: // square
          return [
            [
              [-18, -18],
              [18, -18],
              [18, 18],
              [-18, 18],
            ],
          ];
      }
    };

    const loopY =
      style === "round"
        ? 23.6
        : style === "cat" || style === "dog"
        ? 22.6
        : style === "paw"
        ? 27.5
        : style === "house"
        ? 27.6
        : style === "bone"
        ? 15.6
        : style === "bow"
        ? 16.6
        : 20.6;

    // 1. Draw Base Frame + Keyring Loop (for all styles except qr_only)
    if (style !== "qr_only") {
      drawExtrudedPoly(circlePts(0, loopY, 5.0, 24), -1.2, 1.2, frameColor, "#94A3B8", "#64748B");
      const holeProj = circlePts(0, loopY, 2.4, 20).map(([x, y]) =>
        project(x, y, isShowingBack ? -1.25 : 1.25)
      );
      ctx.fillStyle = "#E7EEFF";
      ctx.beginPath();
      holeProj.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#64748B";
      ctx.lineWidth = 1;
      ctx.stroke();

      for (const poly of getStylePolygons(style)) {
        drawExtrudedPoly(poly, -1.2, 1.2, frameColor, "#94A3B8", "#64748B");
      }
    }

    // 2. Draw Front QR + Small Readable Code (when facing front or qr_only)
    if (qrMatrix.length > 0 && (!isShowingBack || style === "qr_only")) {
      const n = qrMatrix.length;
      const baseQrSize =
        style === "qr_only"
          ? 28.0
          : style === "square"
          ? 25.5
          : style === "bone" || style === "bow"
          ? 19.5
          : 22.0;
      const qrSize = baseQrSize * qrScale;
      const qrCenterY = style === "qr_only" ? 0 : style === "house" ? -1.0 : 1.4;
      const cell = qrSize / n;
      const half = qrSize / 2;
      const zBottom = style === "qr_only" ? -0.5 : 1.2;
      const zTop = style === "qr_only" ? 0.5 : 2.0;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!qrMatrix[r][c]) continue;
          const x0 = -half + c * cell;
          const x1 = x0 + cell;
          const y1 = qrCenterY + half - r * cell;
          const y0 = y1 - cell;

          const p0 = project(x0, y0, zTop);
          const p1 = project(x1, y0, zTop);
          const p2 = project(x1, y1, zTop);
          const p3 = project(x0, y1, zTop);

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

      // Small readable QR code right underneath QR
      if (style !== "qr_only" && showCode) {
        const labelPt = project(0, qrCenterY - half - 2.4, 2.05);
        ctx.save();
        ctx.fillStyle = qrColor;
        ctx.font = '700 11px "Red Hat Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(code.toUpperCase(), labelPt.x, labelPt.y);
        ctx.restore();
      }
    }

    // 3. Draw Back Face Name & Phone (when rotated to back on framed styles)
    if (style !== "qr_only" && isShowingBack) {
      const namePt = project(0, backPhone ? 4.0 : 0, -1.35);
      const phonePt = project(0, backName ? -4.0 : 0, -1.35);
      ctx.save();
      ctx.fillStyle = qrColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (backName.trim()) {
        ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(backName.trim().toUpperCase(), namePt.x, namePt.y);
      }
      if (backPhone.trim()) {
        ctx.font = '600 13px "Red Hat Mono", monospace';
        ctx.fillText(backPhone.trim(), phonePt.x, phonePt.y);
      }
      if (!backName.trim() && !backPhone.trim()) {
        ctx.fillStyle = "#64748B";
        ctx.font = '500 12px "Instrument Sans", sans-serif';
        ctx.fillText("Dorso libre (escribí nombre o teléfono abajo)", namePt.x, namePt.y);
      }
      ctx.restore();
    }
  }, [code, style, qrColor, frameColor, qrScale, showCode, backName, backPhone, rotX, rotY, qrMatrix]);

  if (!code) return null;

  const isBackView = Math.cos(rotY) < 0;
  const queryParams = new URLSearchParams({
    style,
    color: qrColor.replace("#", ""),
    frame_color: frameColor.replace("#", ""),
    size_mm: String(sizeMM),
    qr_scale: qrScale.toFixed(2),
    show_code: showCode ? "true" : "false",
  });
  if (backName.trim()) queryParams.set("name", backName.trim());
  if (backPhone.trim()) queryParams.set("phone", backPhone.trim());
  const qs = queryParams.toString();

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
      <div ref={qrSourceRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas value={targetUrl} size={174} level="M" includeMargin={false} />
      </div>

      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-light-outline-variant flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-warm-amber text-light-on-secondary-container flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              view_in_ar
            </span>
          </div>
          <div>
            <h1 id="studio-3d-title" className="font-headline text-lg font-bold text-atlantic-navy">
              Estudio 3D de Chapa QR {petName ? `· ${petName}` : ""}
            </h1>
            <p className="text-xs text-light-on-surface-variant font-code">
              {code} · {targetUrl}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar estudio 3D"
          className="w-9 h-9 rounded-full border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      </div>

      <div className="p-4 sm:p-5 flex flex-col gap-4 max-h-[82vh] overflow-y-auto">
        {/* 9 Frame Styles */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
          {STYLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStyle(opt.id)}
              className={`p-2 rounded-lg border text-left transition-colors ${
                style === opt.id
                  ? "bg-atlantic-navy text-white border-atlantic-navy"
                  : "bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low"
              }`}
            >
              <div className="text-xs font-bold leading-tight">{opt.label}</div>
              <div className="text-[10px] opacity-80">{opt.dims}</div>
            </button>
          ))}
        </div>

        {/* Interactive 3D Canvas */}
        <div className="relative rounded-xl overflow-hidden border border-light-outline-variant">
          <canvas
            ref={canvasRef}
            width={600}
            height={290}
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
            className="w-full h-[240px] sm:h-[260px] cursor-grab active:cursor-grabbing touch-none block"
          />
          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <span className="px-2.5 py-1 rounded-full bg-white/90 border border-light-outline-variant text-[11px] font-semibold text-atlantic-navy">
              {isBackView ? "Vista: Dorso (Nombre y Teléfono)" : "Vista: Frente (QR + código chico)"}
            </span>
            <div className="flex items-center gap-1.5 pointer-events-auto">
              {style !== "qr_only" && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoSpin(false);
                    setRotX(0.25);
                    setRotY(isBackView ? -0.35 : Math.PI - 0.35);
                  }}
                  className="px-2.5 py-1 rounded-full bg-warm-amber text-light-on-secondary-container text-[11px] font-bold"
                >
                  {isBackView ? "Ver frente" : "Ver dorso"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setAutoSpin((v) => !v)}
                className="px-2.5 py-1 rounded-full bg-atlantic-navy text-white text-[11px] font-semibold"
              >
                {autoSpin ? "Pausar" : "Girar 3D"}
              </button>
            </div>
          </div>
        </div>

        {/* Customization Controls: Frame Color + QR Color + Sizes + Back Name & Phone */}
        <div className="flex flex-col gap-3 p-3.5 rounded-lg bg-light-surface border border-light-outline-variant">
          {style !== "qr_only" && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-light-on-surface">Color del marco / base:</span>
              <div className="flex flex-wrap items-center gap-2">
                {FRAME_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setFrameColor(preset.hex)}
                    aria-label={preset.label}
                    title={preset.label}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      frameColor.toLowerCase() === preset.hex.toLowerCase()
                        ? "border-warm-amber scale-110"
                        : "border-light-outline-variant"
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
                <input
                  type="color"
                  value={frameColor}
                  onChange={(e) => setFrameColor(e.target.value)}
                  aria-label="Color personalizado del marco"
                  className="w-6 h-6 rounded cursor-pointer border border-light-outline-variant p-0"
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-light-on-surface">Color del QR y texto:</span>
            <div className="flex flex-wrap items-center gap-2">
              {QR_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => setQrColor(preset.hex)}
                  aria-label={preset.label}
                  title={preset.label}
                  className={`w-6 h-6 rounded-full border-2 transition-transform ${
                    qrColor.toLowerCase() === preset.hex.toLowerCase()
                      ? "border-warm-amber scale-110"
                      : "border-light-outline-variant"
                  }`}
                  style={{ backgroundColor: preset.hex }}
                />
              ))}
              <input
                type="color"
                value={qrColor}
                onChange={(e) => setQrColor(e.target.value)}
                aria-label="Color personalizado del QR"
                className="w-6 h-6 rounded cursor-pointer border border-light-outline-variant p-0"
              />
            </div>
          </div>

          {/* Pet-Type Responsive Uniform Scale Presets (scales shell + QR + front & back text together) */}
          <div className="flex flex-col gap-2 pt-1">
            <span className="text-xs font-semibold text-light-on-surface">
              Talle según mascota (escala uniforme de carcasa + QR + texto):
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {[
                { label: "Gato / Mini", sub: "24 mm", v: 24 },
                { label: "Chico / Salchicha", sub: "28 mm", v: 28 },
                { label: "Perro Mediano", sub: "34 mm", v: 34 },
                { label: "Perro Grande", sub: "42 mm", v: 42 },
              ].map((sz) => (
                <button
                  key={sz.label}
                  type="button"
                  onClick={() => setSizeMM(sz.v)}
                  className={`px-2.5 py-2 rounded-md border text-left transition-colors ${
                    sizeMM === sz.v
                      ? "bg-atlantic-navy text-white border-atlantic-navy"
                      : "bg-white text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low"
                  }`}
                >
                  <div className="text-[11px] font-bold leading-tight">{sz.label}</div>
                  <div className="text-[10px] opacity-80">{sz.sub}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <label htmlFor="tag-size-mm" className="text-[11px] font-semibold text-light-on-surface-variant">
                  Ancho exacto de chapa: {sizeMM} mm
                </label>
                <input
                  id="tag-size-mm"
                  type="range"
                  min={20}
                  max={54}
                  step={2}
                  value={sizeMM}
                  onChange={(e) => setSizeMM(Number(e.target.value))}
                  className="w-full accent-atlantic-navy"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label htmlFor="qr-scale-range" className="text-[11px] font-semibold text-light-on-surface-variant">
                  Proporción interna del QR: {Math.round(qrScale * 100)}%
                </label>
                <input
                  id="qr-scale-range"
                  type="range"
                  min={0.75}
                  max={1.15}
                  step={0.05}
                  value={qrScale}
                  onChange={(e) => setQrScale(Number(e.target.value))}
                  className="w-full accent-atlantic-navy"
                />
              </div>
            </div>
          </div>

          {style !== "qr_only" && (
            <>
              <label className="flex items-center gap-2 text-xs font-semibold text-light-on-surface cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCode}
                  onChange={(e) => setShowCode(e.target.checked)}
                  className="w-4 h-4 accent-atlantic-navy"
                />
                <span>Mostrar código legible chico ({code}) debajo del QR</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div className="flex flex-col gap-1">
                  <label htmlFor="back-name-input" className="text-[11px] font-semibold text-light-on-surface-variant">
                    Nombre en el dorso (opcional)
                  </label>
                  <input
                    id="back-name-input"
                    type="text"
                    maxLength={18}
                    value={backName}
                    onChange={(e) => setBackName(e.target.value)}
                    placeholder="Ej: TOTO"
                    className="min-h-[40px] px-3 rounded-md bg-white border border-light-outline-variant text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="back-phone-input" className="text-[11px] font-semibold text-light-on-surface-variant">
                    Teléfono en el dorso (opcional)
                  </label>
                  <input
                    id="back-phone-input"
                    type="tel"
                    maxLength={20}
                    value={backPhone}
                    onChange={(e) => setBackPhone(e.target.value)}
                    placeholder="Ej: 223 555-0148"
                    className="min-h-[40px] px-3 rounded-md bg-white border border-light-outline-variant text-sm"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Multi-format Downloads */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.3mf?${qs}`}
            download={`QRCan-${code}-${style}.3mf`}
            className="min-h-[46px] px-4 rounded-md bg-warm-amber text-light-on-secondary-container font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-secondary-container"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              view_in_ar
            </span>
            <span>
              {style === "qr_only" ? "Descargar 3MF (Solo QR)" : "Descargar 3MF (3D Dual-Color)"}
            </span>
          </a>

          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.stl?${qs}`}
            download={`QRCan-${code}-${style}.stl`}
            className="min-h-[46px] px-4 rounded-md bg-atlantic-navy text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-primary"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              deployed_code
            </span>
            <span>Descargar STL (3D Universal)</span>
          </a>

          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.svg?${qs}`}
            download={`QRCan-${code}-${style}.svg`}
            className="min-h-[42px] px-4 rounded-md border border-light-outline-variant bg-white text-atlantic-navy font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              draw
            </span>
            <span>Descargar SVG (Frente + Dorso)</span>
          </a>

          <a
            href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.png`}
            download={`QRCan-${code}.png`}
            className="min-h-[42px] px-4 rounded-md border border-light-outline-variant bg-white text-atlantic-navy font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low"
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
