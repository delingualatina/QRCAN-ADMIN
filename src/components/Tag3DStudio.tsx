"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeCanvas } from "qrcode.react";
import { API_URL, PUBLIC_WEB_URL } from "@/lib/api";

export type Tag3DStyle =
  | "round"
  | "square"
  | "bone"
  | "cat"
  | "dog"
  | "paw"
  | "bow"
  | "house"
  | "bone_classic"
  | "bone_bevel"
  | "cat_heart"
  | "paw_plaque"
  | "paw_cute"
  | "cat_full"
  | "cat_whiskers"
  | "paw_ring"
  | "qr_only";

interface Tag3DStudioProps {
  code: string;
  initialPetName?: string;
  initialPetPhone?: string;
  backHref?: string;
}

const STYLE_OPTIONS: { id: Tag3DStyle; label: string; dims: string }[] = [
  { id: "paw_ring", label: "Pata Aro Pro", dims: "3MF Diseñador" },
  { id: "bone_bevel", label: "Hueso Relieve", dims: "3MF Diseñador" },
  { id: "bone_classic", label: "Hueso Largo", dims: "3MF Diseñador" },
  { id: "cat_heart", label: "Corazón Gato", dims: "3MF Diseñador" },
  { id: "paw_plaque", label: "Huella Relieve", dims: "3MF Diseñador" },
  { id: "paw_cute", label: "Huella Compacta", dims: "3MF Diseñador" },
  { id: "cat_whiskers", label: "Gato Bigotes", dims: "3MF Diseñador" },
  { id: "cat_full", label: "Gatito Entero", dims: "3MF Diseñador" },
  { id: "round", label: "Redonda", dims: "Clásica" },
  { id: "square", label: "Cuadrada", dims: "Bordes suaves" },
  { id: "bone", label: "Huesito", dims: "Perro" },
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

export function Tag3DStudio({
  code,
  initialPetName = "",
  initialPetPhone = "",
  backHref = "/pets",
}: Tag3DStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const qrSourceRef = useRef<HTMLDivElement>(null);

  const [style, setStyle] = useState<Tag3DStyle>("round");
  const [qrColor, setQrColor] = useState("#000000");
  const [frameColor, setFrameColor] = useState("#FFFFFF");
  const [sizeMM, setSizeMM] = useState(28);
  const [qrScale, setQrScale] = useState(1.0);
  const [showCode, setShowCode] = useState(true);
  const [backName, setBackName] = useState(initialPetName);
  const [backPhone, setBackPhone] = useState(initialPetPhone);

  const [rotY, setRotY] = useState(-0.35);
  const [rotX, setRotX] = useState(0.42);
  const [autoSpin, setAutoSpin] = useState(false);
  const [dragging, setDragging] = useState(false);
  const lastPointer = useRef({ x: 0, y: 0 });
  const [qrMatrix, setQrMatrix] = useState<boolean[][]>([]);

  const targetUrl = `${PUBLIC_WEB_URL}/c/${code}`;

  useEffect(() => {
    setBackName(initialPetName);
    setBackPhone(initialPetPhone);
  }, [initialPetName, initialPetPhone]);

  // Sample hidden QRCodeCanvas into boolean matrix
  useEffect(() => {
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
    if (!autoSpin || dragging) return;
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
  }, [autoSpin, dragging]);

  // Render interactive 3D tag preview
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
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

    const baseScale = style === "bone" || style === "bow" || style === "dog" || style === "paw" ? 6.2 : 7.2;
    const cx = w / 2;
    const cy = h / 2 + 12;

    const project = (x: number, y: number, z: number) => {
      const x1 = x * cosY - z * sinY;
      const z1 = x * sinY + z * cosY;
      const y2 = y * cosX - z1 * sinX;
      const z2 = y * sinX + z1 * cosX;
      const persp = 280 / (280 - z2);
      return { x: cx + x1 * baseScale * persp, y: cy - y2 * baseScale * persp, z: z2 };
    };

    const circlePts = (ox: number, oy: number, r: number, segs = 40): [number, number][] =>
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
      segs = 28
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
      ctx.lineWidth = 1.1;
      ctx.stroke();
    };

    const getStylePolygons = (st: Tag3DStyle): [number, number][][] => {
      switch (st) {
        case "round":
          return [circlePts(0, 0, 21, 48)];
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
            circlePts(0, 0, 20, 48),
          ];
        case "cat_whiskers":
          return [
            [[-16, 8], [-5, 15.5], [-15, 24.5]],
            [[5, 15.5], [16, 8], [15, 24.5]],
            [[-26, 2], [-16, 0.5], [-16, -1.2], [-26, 0.2]],
            [[-27, -3.5], [-16, -3], [-16, -4.7], [-27, -5.2]],
            [[-25, -9], [-15, -6.5], [-15, -8.2], [-25, -10.7]],
            [[16, 0.5], [26, 2], [26, 0.2], [16, -1.2]],
            [[16, -3], [27, -3.5], [27, -5.2], [16, -4.7]],
            [[15, -6.5], [25, -9], [25, -10.7], [15, -8.2]],
            ellipsePts(0, -1, 19.5, 17, 0, 48),
          ];
        case "cat_heart": {
          const heart: [number, number][] = [];
          for (let i = 0; i < 48; i++) {
            const t = (2 * Math.PI * i) / 48;
            const hx = 16 * Math.pow(Math.sin(t), 3) * 1.32;
            const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 1.25 - 1;
            heart.push([hx, hy]);
          }
          return [
            [[-19, 10], [-9, 16], [-18, 26]],
            [[9, 16], [19, 10], [18, 26]],
            heart,
            circlePts(13, -7, 5.5, 20),
            circlePts(9, -1, 2.3, 14),
            circlePts(13.5, 0.5, 2.3, 14),
            circlePts(17.5, -1.5, 2.3, 14),
          ];
        }
        case "cat_full":
          return [
            [[-21, 7], [-14, 11], [-20, 18]],
            [[-12, 11], [-6, 7], [-7, 18]],
            circlePts(-13.5, 4, 9.5, 32),
            ellipsePts(2, -3, 15.5, 10.5, 0, 36),
            [[-10, -16], [-5, -16], [-5, -7], [-10, -7]],
            [[-2, -16], [3, -16], [3, -7], [-2, -7]],
            [[8, -16], [13, -16], [13, -7], [8, -7]],
            circlePts(19.5, 7, 6.2, 24),
            [[13, -1], [21, 2], [19, 5], [12, 2]],
          ];
        case "dog":
          return [
            ellipsePts(-19.5, -2, 6.2, 12.5, 0.25, 28),
            ellipsePts(19.5, -2, 6.2, 12.5, -0.25, 28),
            circlePts(0, 0, 20, 48),
          ];
        case "paw":
        case "paw_plaque":
          return [
            ellipsePts(-16.5, 13, 6.2, 7.6, 0.35, 24),
            ellipsePts(-6, 20.5, 6.0, 7.8, 0.12, 24),
            ellipsePts(6, 20.5, 6.0, 7.8, -0.12, 24),
            ellipsePts(16.5, 13, 6.2, 7.6, -0.35, 24),
            ellipsePts(0, -1, 19.5, 17.0, 0, 44),
          ];
        case "paw_cute":
          return [
            ellipsePts(-15.5, 11, 5.8, 7.0, 0.38, 24),
            ellipsePts(-5.5, 18.5, 5.8, 7.5, 0.14, 24),
            ellipsePts(5.5, 18.5, 5.8, 7.5, -0.14, 24),
            ellipsePts(15.5, 11, 5.8, 7.0, -0.38, 24),
            ellipsePts(0, -3, 18.0, 15.5, 0, 44),
          ];
        case "paw_ring":
          return [
            ellipsePts(-14.5, 9, 7.5, 8.5, 0.3, 24),
            ellipsePts(-5.5, 17.5, 7.2, 8.8, 0.1, 24),
            ellipsePts(5.5, 17.5, 7.2, 8.8, -0.1, 24),
            ellipsePts(14.5, 9, 7.5, 8.5, -0.3, 24),
            ellipsePts(-7, -11, 10.5, 10.0, 0, 28),
            ellipsePts(7, -11, 10.5, 10.0, 0, 28),
            ellipsePts(0, -2, 18.5, 16.5, 0, 44),
          ];
        case "bone":
        case "bone_bevel":
          return [
            circlePts(-18, -7, 9, 28),
            circlePts(-18, 7, 9, 28),
            circlePts(18, -7, 9, 28),
            circlePts(18, 7, 9, 28),
            [
              [-18, -13],
              [18, -13],
              [18, 13],
              [-18, 13],
            ],
          ];
        case "bone_classic":
          return [
            circlePts(-23, -5.5, 7.0, 28),
            circlePts(-23, 5.5, 7.0, 28),
            circlePts(23, -5.5, 7.0, 28),
            circlePts(23, 5.5, 7.0, 28),
            [
              [-23, -8.5],
              [23, -8.5],
              [23, 8.5],
              [-23, 8.5],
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
        default:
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

    const getLayout = (st: Tag3DStyle) => {
      switch (st) {
        case "round":
          return { loopX: 0, loopY: 23.2, qrX: 0, qrY: 1.4, qrSize: 21.0 };
        case "square":
          return { loopX: 0, loopY: 20.2, qrX: 0, qrY: 1.4, qrSize: 23.5 };
        case "cat":
        case "dog":
          return { loopX: 0, loopY: 22.0, qrX: 0, qrY: 1.2, qrSize: 20.5 };
        case "paw":
          return { loopX: 0, loopY: 25.2, qrX: 0, qrY: -1.5, qrSize: 18.5 };
        case "paw_plaque":
          return { loopX: 0, loopY: 25.2, qrX: 0, qrY: -3.0, qrSize: 16.0 };
        case "paw_cute":
          return { loopX: 0, loopY: 23.2, qrX: 0, qrY: -4.2, qrSize: 15.2 };
        case "paw_ring":
          return { loopX: 0, loopY: 23.2, qrX: 0, qrY: -2.5, qrSize: 18.0 };
        case "bone":
        case "bone_bevel":
          return { loopX: 0, loopY: 15.2, qrX: 0, qrY: 1.0, qrSize: 17.5 };
        case "bone_classic":
          return { loopX: 0, loopY: 10.6, qrX: 0, qrY: 0.8, qrSize: 11.2 };
        case "cat_heart":
          return { loopX: 0, loopY: 15.0, qrX: -2.2, qrY: 1.2, qrSize: 16.5 };
        case "cat_whiskers":
          return { loopX: 0, loopY: 17.6, qrX: 0, qrY: -1.5, qrSize: 16.5 };
        case "cat_full":
          return { loopX: 2.0, loopY: 9.0, qrX: 2.5, qrY: -2.2, qrSize: 11.5 };
        case "bow":
          return { loopX: 0, loopY: 16.0, qrX: 0, qrY: 1.0, qrSize: 18.0 };
        case "house":
          return { loopX: 0, loopY: 26.5, qrX: 0, qrY: -1.5, qrSize: 20.5 };
        default:
          return { loopX: 0, loopY: 20.2, qrX: 0, qrY: 0, qrSize: 26.0 };
      }
    };
    const layout = getLayout(style);

    if (style !== "qr_only") {
      drawExtrudedPoly(circlePts(layout.loopX, layout.loopY, 4.6, 24), -1.2, 1.2, frameColor, "#94A3B8", "#64748B");
      const holeProj = circlePts(layout.loopX, layout.loopY, 2.2, 20).map(([x, y]) =>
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

    if (qrMatrix.length > 0 && (!isShowingBack || style === "qr_only")) {
      const n = qrMatrix.length;
      const baseQrSize = style === "qr_only" ? 28.0 : layout.qrSize;
      const qrSize = baseQrSize * qrScale;
      const qrCenterX = style === "qr_only" ? 0 : layout.qrX;
      const qrCenterY = style === "qr_only" ? 0 : layout.qrY;
      const cell = qrSize / n;
      const half = qrSize / 2;
      const zBottom = style === "qr_only" ? -0.5 : 1.2;
      const zTop = style === "qr_only" ? 0.5 : 2.0;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!qrMatrix[r][c]) continue;
          const x0 = qrCenterX - half + c * cell;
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

      if (style !== "qr_only" && showCode) {
        const labelPt = project(qrCenterX, qrCenterY - half - 2.1, 2.05);
        ctx.save();
        ctx.fillStyle = qrColor;
        ctx.font = '700 13px "Red Hat Mono", monospace';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(code.toUpperCase(), labelPt.x, labelPt.y);
        ctx.restore();
      }
    }

    if (style !== "qr_only" && isShowingBack) {
      const namePt = project(0, backPhone ? 4.0 : 0, -1.35);
      const phonePt = project(0, backName ? -4.0 : 0, -1.35);
      ctx.save();
      ctx.fillStyle = qrColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (backName.trim()) {
        ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(backName.trim().toUpperCase(), namePt.x, namePt.y);
      }
      if (backPhone.trim()) {
        ctx.font = '600 15px "Red Hat Mono", monospace';
        ctx.fillText(backPhone.trim(), phonePt.x, phonePt.y);
      }
      if (!backName.trim() && !backPhone.trim()) {
        ctx.fillStyle = "#64748B";
        ctx.font = '500 14px "Instrument Sans", sans-serif';
        ctx.fillText("Dorso libre (escribí nombre o teléfono en el panel)", namePt.x, namePt.y);
      }
      ctx.restore();
    }
  }, [code, style, qrColor, frameColor, qrScale, showCode, backName, backPhone, rotX, rotY, qrMatrix]);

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
    <div className="flex flex-col gap-6">
      <div ref={qrSourceRef} className="hidden" aria-hidden="true">
        <QRCodeCanvas value={targetUrl} size={174} level="M" includeMargin={false} />
      </div>

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={backHref}
            aria-label="Volver"
            className="w-10 h-10 rounded-full bg-white border border-light-outline-variant flex items-center justify-center text-atlantic-navy hover:bg-light-surface-container-low"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <div>
            <h1 className="font-display text-2xl font-bold text-atlantic-navy">
              Estudio 3D de Chapa QR {initialPetName ? `· ${initialPetName}` : ""}
            </h1>
            <p className="text-xs text-light-on-surface-variant font-code">
              {code} · {targetUrl}
            </p>
          </div>
        </div>

        <a
          href={targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-md border border-light-outline-variant bg-white text-atlantic-navy font-semibold text-sm hover:bg-light-surface-container-low"
        >
          <span>Abrir perfil público</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            open_in_new
          </span>
        </a>
      </div>

      {/* Dedicated Full-Page Two-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Big Interactive 3D Viewport + Download Buttons */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded-xl overflow-hidden border border-light-outline-variant bg-white">
            <canvas
              ref={canvasRef}
              width={760}
              height={460}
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
              className="w-full h-[360px] sm:h-[440px] cursor-grab active:cursor-grabbing touch-none block"
            />
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <span className="px-3 py-1.5 rounded-full bg-white/95 border border-light-outline-variant text-xs font-semibold text-atlantic-navy">
                {isBackView ? "Dorso (Nombre y Teléfono)" : `Frente (QR · ${sizeMM} mm)`} · Arrastrá para rotar
              </span>
              <div className="flex items-center gap-2 pointer-events-auto">
                {style !== "qr_only" && (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoSpin(false);
                      setRotX(0.25);
                      setRotY(isBackView ? -0.35 : Math.PI - 0.35);
                    }}
                    className="px-3.5 py-1.5 rounded-full bg-warm-amber text-light-on-secondary-container text-xs font-bold shadow-sm"
                  >
                    {isBackView ? "Ver frente" : "Ver dorso"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAutoSpin((v) => !v)}
                  className="px-3.5 py-1.5 rounded-full bg-atlantic-navy text-white text-xs font-semibold shadow-sm"
                >
                  {autoSpin ? "Pausar giro" : "Girar 3D"}
                </button>
              </div>
            </div>
          </div>

          {/* Multi-format Download Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.3mf?${qs}`}
              download={`QRCan-${code}-${style}-${sizeMM}mm.3mf`}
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
              href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.stl?${qs}`}
              download={`QRCan-${code}-${style}-${sizeMM}mm.stl`}
              className="min-h-[48px] px-4 rounded-md bg-atlantic-navy text-white font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-primary"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                deployed_code
              </span>
              <span>Descargar STL (3D Universal)</span>
            </a>

            <a
              href={`${API_URL}/api/v1/public/tags/${encodeURIComponent(code)}/qr.svg?${qs}`}
              download={`QRCan-${code}-${style}.svg`}
              className="min-h-[44px] px-4 rounded-md border border-light-outline-variant bg-white text-atlantic-navy font-semibold text-sm inline-flex items-center justify-center gap-2 hover:bg-light-surface-container-low"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                draw
              </span>
              <span>Descargar SVG (Frente + Dorso)</span>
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
        </section>

        {/* Right Column: Style, Pet Size, Colors, and Back-Side Text */}
        <aside className="lg:col-span-5 bg-white border border-light-outline-variant rounded-xl p-5 flex flex-col gap-5">
          {/* 9 Frame Styles */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-atlantic-navy uppercase tracking-wide">
              1. Diseño de chapa
            </span>
            <div className="grid grid-cols-3 gap-1.5">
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
          </div>

          {/* Pet-Type Responsive Uniform Scale Presets */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-atlantic-navy uppercase tracking-wide">
              2. Talle según mascota (escala uniforme)
            </span>
            <div className="grid grid-cols-2 gap-1.5">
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
                  className={`px-3 py-2 rounded-md border text-left transition-colors ${
                    sizeMM === sz.v
                      ? "bg-atlantic-navy text-white border-atlantic-navy"
                      : "bg-light-surface text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low"
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">{sz.label}</div>
                  <div className="text-[11px] opacity-80">{sz.sub}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <label htmlFor="tag-size-mm" className="text-[11px] font-semibold text-light-on-surface-variant">
                  Ancho exacto: {sizeMM} mm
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
                  Tamaño QR: {Math.round(qrScale * 100)}%
                </label>
                <input
                  id="qr-scale-range"
                  type="range"
                  min={0.5}
                  max={1.15}
                  step={0.05}
                  value={qrScale}
                  onChange={(e) => setQrScale(Number(e.target.value))}
                  className="w-full accent-atlantic-navy"
                />
              </div>
            </div>

            {(() => {
              const estQrMM = Math.round(sizeMM * 0.48 * qrScale * 10) / 10;
              const estModuleMM = Math.round((estQrMM / 29) * 100) / 100;
              const isTight = estModuleMM < 0.4;
              return (
                <div
                  className={`text-[11px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2 ${
                    isTight
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-emerald-50 border-emerald-200 text-emerald-900"
                  }`}
                >
                  <span>
                    QR estimado: <strong>{estQrMM} mm</strong> · Píxel: <strong>{estModuleMM} mm</strong>
                  </span>
                  <span className="font-semibold">
                    {isTight ? "⚠️ Usar boquilla 0.2 mm o agrandar chapa" : "✓ Óptimo boquilla 0.4 mm"}
                  </span>
                </div>
              );
            })()}
          </div>

          {/* Colors */}
          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold text-atlantic-navy uppercase tracking-wide">
              3. Colores (Filamento / Impresión)
            </span>

            {style !== "qr_only" && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold">Marco / Base:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {FRAME_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      onClick={() => setFrameColor(preset.hex)}
                      aria-label={preset.label}
                      title={preset.label}
                      className={`w-6 h-6 rounded-full border-2 ${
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

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">QR y texto:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {QR_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    onClick={() => setQrColor(preset.hex)}
                    aria-label={preset.label}
                    title={preset.label}
                    className={`w-6 h-6 rounded-full border-2 ${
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
          </div>

          {/* Front small code + Back text */}
          {style !== "qr_only" && (
            <div className="flex flex-col gap-3 pt-1 border-t border-light-outline-variant">
              <span className="text-xs font-bold text-atlantic-navy uppercase tracking-wide pt-1">
                4. Texto frente y dorso
              </span>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={showCode}
                  onChange={(e) => setShowCode(e.target.checked)}
                  className="w-4 h-4 accent-atlantic-navy"
                />
                <span>Mostrar código legible chico ({code}) debajo del QR</span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label htmlFor="back-name-input" className="text-[11px] font-semibold text-light-on-surface-variant">
                    Nombre en el dorso
                  </label>
                  <input
                    id="back-name-input"
                    type="text"
                    maxLength={18}
                    value={backName}
                    onChange={(e) => setBackName(e.target.value)}
                    placeholder="Ej: TOTO"
                    className="min-h-[40px] px-3 rounded-md bg-light-surface border border-light-outline-variant text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="back-phone-input" className="text-[11px] font-semibold text-light-on-surface-variant">
                    Teléfono en el dorso
                  </label>
                  <input
                    id="back-phone-input"
                    type="tel"
                    maxLength={20}
                    value={backPhone}
                    onChange={(e) => setBackPhone(e.target.value)}
                    placeholder="Ej: 223 555-0148"
                    className="min-h-[40px] px-3 rounded-md bg-light-surface border border-light-outline-variant text-sm"
                  />
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
