"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadSwarnaState, saveSwarnaState } from "./storage";
import type { RangoliBrush, RangoliStroke } from "./types";

interface RangoliStudioProps {
  reducedMotion: boolean;
  onSendToGreeting: (symmetry: number) => void;
  onToast: (message: string) => void;
}

const SWATCHES = [
  { color: "#f6c75f", label: "Gold" },
  { color: "#fb773d", label: "Marigold" },
  { color: "#e65c85", label: "Rose" },
  { color: "#6bc4a0", label: "Emerald" },
  { color: "#9c8bea", label: "Violet" },
  { color: "#fff2d5", label: "Ivory" },
];

export function RangoliStudio({
  reducedMotion,
  onSendToGreeting,
  onToast,
}: RangoliStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<RangoliStroke[]>([]);
  const redoRef = useRef<RangoliStroke[]>([]);
  const drawingRef = useRef(false);
  const savedBgImageRef = useRef<HTMLImageElement | null>(null);

  const [brush, setBrush] = useState<RangoliBrush>("gold");
  const [symmetry, setSymmetry] = useState(8);
  const [brushSize, setBrushSize] = useState(12);
  const [intensity, setIntensity] = useState(72);
  const [mirror, setMirror] = useState(false);
  const [color, setColor] = useState("#f6c75f");
  const [pulseOn, setPulseOn] = useState(false);

  const drawStroke = useCallback(
    (ctx: CanvasRenderingContext2D, s: RangoliStroke, w: number, h: number) => {
      const cx = w / 2;
      const cy = h / 2;
      const n = s.n || 8;
      const mir = s.mirror || false;
      ctx.save();
      ctx.globalAlpha = (s.intensity || 75) / 100;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let k = 0; k < n * (mir ? 2 : 1); k++) {
        const angle = (2 * Math.PI * (k % n)) / n;
        const flip = k >= n;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        if (flip) ctx.scale(1, -1);
        ctx.translate(-cx, -cy);

        if (s.brush === "diya" || s.brush === "gem" || s.brush === "petal") {
          const step = Math.max(1, Math.floor(11 / (s.size / 9)));
          for (let j = 0; j < s.points.length; j += step) {
            const p = s.points[j];
            if (s.brush === "diya") {
              ctx.shadowBlur = 16;
              ctx.shadowColor = "#ffb535";
              ctx.fillStyle = "#c58b37";
              ctx.beginPath();
              ctx.ellipse(p.x, p.y + 3, s.size * 1.2, s.size * 0.48, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#ff9c26";
              ctx.beginPath();
              ctx.ellipse(
                p.x,
                p.y - s.size * 0.4,
                s.size * 0.24,
                s.size * 0.62,
                0,
                0,
                Math.PI * 2
              );
              ctx.fill();
            } else if (s.brush === "gem") {
              ctx.shadowBlur = 9;
              ctx.shadowColor = s.color;
              ctx.fillStyle = s.color;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y - s.size);
              ctx.lineTo(p.x + s.size * 0.75, p.y - s.size * 0.2);
              ctx.lineTo(p.x + s.size * 0.45, p.y + s.size * 0.8);
              ctx.lineTo(p.x - s.size * 0.45, p.y + s.size * 0.8);
              ctx.lineTo(p.x - s.size * 0.75, p.y - s.size * 0.2);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = "#fff4c6";
              ctx.lineWidth = 1;
              ctx.stroke();
            } else {
              ctx.save();
              ctx.translate(p.x, p.y);
              ctx.rotate(j * 0.45);
              for (let q = 0; q < 5; q++) {
                ctx.rotate((Math.PI * 2) / 5);
                ctx.fillStyle = j % 2 ? "#e78353" : s.color;
                ctx.beginPath();
                ctx.ellipse(0, -s.size * 0.45, s.size * 0.24, s.size * 0.57, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = "#f7d486";
              ctx.beginPath();
              ctx.arc(0, 0, s.size * 0.18, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        } else if (s.points.length > 0) {
          ctx.beginPath();
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let j = 1; j < s.points.length; j++) {
            const a = s.points[j - 1];
            const b = s.points[j];
            ctx.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
          }
          const last = s.points[s.points.length - 1];
          const grad = ctx.createLinearGradient(cx, cy, last.x, last.y);
          grad.addColorStop(0, s.color);
          grad.addColorStop(0.52, s.brush === "gulal" ? "#fff3ca" : s.color);
          grad.addColorStop(1, s.color);
          ctx.strokeStyle = grad;
          ctx.lineWidth = s.size * (s.brush === "gulal" ? 0.55 : 1);
          ctx.shadowBlur =
            s.brush === "gold" ? s.size * 1.3 : s.brush === "gulal" ? s.size * 0.3 : 0;
          ctx.shadowColor = s.color;
          ctx.stroke();

          if (s.brush === "gulal") {
            for (let j = 0; j < s.points.length; j += 2) {
              const p = s.points[j];
              ctx.fillStyle = s.color;
              ctx.globalAlpha = 0.16;
              ctx.beginPath();
              ctx.arc(
                p.x + (Math.random() - 0.5) * s.size * 2,
                p.y + (Math.random() - 0.5) * s.size * 2,
                Math.random() * s.size * 0.3,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      ctx.restore();
    },
    []
  );

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#08060d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (savedBgImageRef.current && savedBgImageRef.current.complete) {
      ctx.drawImage(savedBgImageRef.current, 0, 0, canvas.width, canvas.height);
    }
    for (const s of strokesRef.current) {
      drawStroke(ctx, s, canvas.width, canvas.height);
    }
  }, [drawStroke]);

  useEffect(() => {
    const saved = loadSwarnaState();
    if (saved.rangoli) {
      const img = new Image();
      img.onload = () => {
        savedBgImageRef.current = img;
        redraw();
      };
      img.src = saved.rangoli;
    } else {
      redraw();
    }
  }, [redraw]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!pulseOn || reducedMotion) {
      if (canvas) canvas.style.filter = "";
      return;
    }
    let raf = 0;
    const animate = () => {
      if (canvas) {
        const glow = 12 + Math.sin(performance.now() / 700) * 8;
        canvas.style.filter = `drop-shadow(0 0 ${glow}px #dbb464)`;
      }
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(raf);
      if (canvas) canvas.style.filter = "";
    };
  }, [pulseOn, reducedMotion]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * canvas.width) / rect.width,
      y: ((e.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const p = getCanvasCoords(e);
    redoRef.current = [];
    strokesRef.current.push({
      points: [p],
      color,
      brush,
      size: brushSize,
      intensity,
      n: symmetry,
      mirror,
    });
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const current = strokesRef.current[strokesRef.current.length - 1];
    if (!current) return;
    const p = getCanvasCoords(e);
    const last = current.points[current.points.length - 1];
    const dist = Math.hypot(p.x - last.x, p.y - last.y);
    const steps = Math.max(1, Math.ceil(dist / 4));
    for (let i = 1; i <= steps; i++) {
      current.points.push({
        x: last.x + ((p.x - last.x) * i) / steps,
        y: last.y + ((p.y - last.y) * i) / steps,
      });
    }
    redraw();
  };

  const handlePointerEnd = () => {
    drawingRef.current = false;
  };

  const handleUndo = () => {
    if (strokesRef.current.length) {
      redoRef.current.push(strokesRef.current.pop()!);
      redraw();
    }
  };

  const handleRedo = () => {
    if (redoRef.current.length) {
      strokesRef.current.push(redoRef.current.pop()!);
      redraw();
    }
  };

  const handleClear = () => {
    savedBgImageRef.current = null;
    strokesRef.current = [];
    redoRef.current = [];
    redraw();
  };

  const handleGenerateMandala = () => {
    const cx = 450;
    const cy = 450;
    const n = symmetry;
    savedBgImageRef.current = null;
    strokesRef.current = [];
    redoRef.current = [];
    const seed = Math.random() * 100;
    const ringColors = ["#f6c75f", "#fb773d", "#e65c85", "#6bc4a0", "#9c8bea"];

    for (let ring = 0; ring < 7; ring++) {
      const pts = [];
      for (let i = 0; i < 900; i++) {
        const t = (i / 900) * Math.PI * 2;
        const rr =
          35 +
          ring * 39 +
          Math.sin(t * (n / 2) + seed + ring) * (ring % 2 ? 13 : 24) +
          Math.cos(t * 3 + seed) * 7;
        pts.push({ x: cx + Math.cos(t) * rr, y: cy + Math.sin(t) * rr });
      }
      strokesRef.current.push({
        points: pts,
        color: ringColors[ring % ringColors.length],
        brush: "gold",
        size: 2 + ring * 0.55,
        intensity: 80,
        n,
        mirror: true,
      });
    }

    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const pts = [];
      for (let j = 0; j < 60; j++) {
        const q = j / 59;
        const rr = 80 + Math.sin(q * Math.PI) * 90;
        pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr });
      }
      strokesRef.current.push({
        points: pts,
        color: "#f2c66c",
        brush: "petal",
        size: 12,
        intensity: 85,
        n: 1,
        mirror: false,
      });
    }

    redraw();
    const canvas = canvasRef.current;
    if (canvas) {
      saveSwarnaState({
        rangoli: canvas.toDataURL("image/jpeg", 0.72).slice(0, 400000),
      });
    }
    onToast("A new mandala has bloomed.");
  };

  const handleSavePng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = "swarna-rangoli.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    saveSwarnaState({
      rangoli: canvas.toDataURL("image/jpeg", 0.72).slice(0, 400000),
    });
    onToast("Rangoli saved on this device.");
  };

  const handleSendToGreeting = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      saveSwarnaState({
        rangoli: canvas.toDataURL("image/jpeg", 0.72).slice(0, 400000),
      });
    }
    onSendToGreeting(symmetry);
  };

  return (
    <section
      aria-label="Royal Rangoli Studio"
      className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 pb-36"
    >
      <div className="max-w-3xl pb-6 border-b border-gold/25 mb-8">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85 mb-2">
          MODULE 02 · THE RANGOLI ATELIER
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl gold-gradient-text mb-3">
          Draw in the light.
        </h1>
        <p className="text-sm text-stone-300/85 leading-relaxed font-light">
          Every stroke travels around the center. Choose a brush, set your
          symmetry, and make a pattern that belongs to you. Your canvas stays in
          this browser.
        </p>
      </div>

      <div className="royal-card rounded-2xl p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-6 items-start">
        <div className="flex justify-center">
          <div className="w-full max-w-[640px] rounded-3xl sm:rounded-full border-4 border-double border-gold/70 p-2.5 sm:p-4 bg-gradient-to-b from-[#1d1228] to-[#08060d] shadow-[0_24px_70px_rgba(0,0,0,0.7),0_0_40px_rgba(219,180,100,0.16)]">
            <canvas
              ref={canvasRef}
              width={900}
              height={900}
              aria-label="Interactive Rangoli drawing canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onLostPointerCapture={handlePointerEnd}
              className="block w-full aspect-square rounded-2xl sm:rounded-full touch-none cursor-crosshair bg-[#08060d]"
            />
          </div>
        </div>

        <div className="rounded-xl border border-gold/20 bg-royal-bg/70 p-4 sm:p-5 space-y-4">
          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90">
            Brush
            <select
              value={brush}
              onChange={(e) => setBrush(e.target.value as RangoliBrush)}
              className="rounded-lg border border-gold/30 bg-royal-surface px-3 py-2 text-xs text-[#f3ede2] normal-case"
            >
              <option value="gold">Liquid gold</option>
              <option value="gulal">Festival gulal</option>
              <option value="petal">Flower petals</option>
              <option value="diya">Glowing diya</option>
              <option value="gem">Royal gemstone</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90">
            Symmetry
            <select
              value={symmetry}
              onChange={(e) => setSymmetry(Number(e.target.value))}
              className="rounded-lg border border-gold/30 bg-royal-surface px-3 py-2 text-xs text-[#f3ede2] normal-case"
            >
              <option value={6}>6-fold</option>
              <option value={8}>8-fold</option>
              <option value={12}>12-fold</option>
              <option value={16}>16-fold</option>
            </select>
          </label>

          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90">
            Brush size ({brushSize}px)
            <input
              type="range"
              min={2}
              max={45}
              value={brushSize}
              onChange={(e) => setBrushSize(Number(e.target.value))}
              className="accent-[#dbb464]"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90">
            Intensity ({intensity}%)
            <input
              type="range"
              min={1}
              max={100}
              value={intensity}
              onChange={(e) => setIntensity(Number(e.target.value))}
              className="accent-[#dbb464]"
            />
          </label>

          <label className="flex items-center gap-2.5 text-xs text-stone-200 cursor-pointer">
            <input
              type="checkbox"
              checked={mirror}
              onChange={(e) => setMirror(e.target.checked)}
              className="accent-[#dbb464] rounded"
            />
            Mirror symmetry
          </label>

          <div>
            <p className="text-[10px] tracking-[0.2em] uppercase text-gold/80 mb-2">
              COLOR
            </p>
            <div className="flex flex-wrap gap-2">
              {SWATCHES.map((s) => (
                <button
                  key={s.color}
                  type="button"
                  aria-label={s.label}
                  onClick={() => setColor(s.color)}
                  style={{ backgroundColor: s.color }}
                  className={`w-6 h-6 rounded-full border transition-transform ${
                    color === s.color
                      ? "border-white scale-110 ring-2 ring-gold"
                      : "border-gold/70 hover:scale-105"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={handleUndo}
              className="px-3 py-1.5 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-[11px] text-stone-200"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="px-3 py-1.5 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-[11px] text-stone-200"
            >
              Redo
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="px-3 py-1.5 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-[11px] text-stone-200"
            >
              Clear
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGenerateMandala}
              className="gold-pill-btn px-4 py-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.1em]"
            >
              Grow a mandala
            </button>
            <button
              type="button"
              onClick={() => setPulseOn((p) => !p)}
              className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-[11px] text-stone-200"
            >
              Prana pulse: {pulseOn ? "on" : "off"}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleSavePng}
              className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-[11px] text-stone-200"
            >
              Save PNG
            </button>
            <button
              type="button"
              onClick={handleSendToGreeting}
              className="px-3.5 py-2 rounded-full border border-gold/45 bg-gold/10 hover:bg-gold/20 text-[11px] text-gold-light"
            >
              Send to greeting
            </button>
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed">
            Artwork is saved locally and never uploaded. PNG export uses the
            native 900×900 canvas resolution.
          </p>
        </div>
      </div>
    </section>
  );
}
