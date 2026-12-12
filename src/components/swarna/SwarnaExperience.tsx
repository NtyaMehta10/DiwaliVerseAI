"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { swarnaAudio } from "./audio";
import { FestivalArcade } from "./FestivalArcade";
import { FloatingDock } from "./FloatingDock";
import { PalaceHero } from "./PalaceHero";
import { RangoliStudio } from "./RangoliStudio";
import { RoyalGreetingStudio } from "./RoyalGreetingStudio";
import {
  decodeShagunPayload,
  loadSwarnaState,
  saveSwarnaState,
} from "./storage";
import { SwarnaTopBar } from "./SwarnaTopBar";
import type { SceneMode, ShagunPayload, SwarnaModule } from "./types";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  h: number;
  r: number;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  l: number;
}

export function SwarnaExperience() {
  const [activeModule, setActiveModule] = useState<SwarnaModule>("palace");
  const [sceneMode, setSceneMode] = useState<SceneMode>("midnight");
  const [muted, setMuted] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [motionLevel, setMotionLevel] = useState(60);
  const [particleQuality, setParticleQuality] = useState(65);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [wishText, setWishText] = useState("");
  const [saveWishLocal, setSaveWishLocal] = useState(true);
  const [awakeningOpen, setAwakeningOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sharedPayload, setSharedPayload] = useState<ShagunPayload | null>(null);
  const [rangoliSymmetry, setRangoliSymmetry] = useState(8);
  const [autoIncludeRangoli, setAutoIncludeRangoli] = useState(false);

  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const petalsRef = useRef<Petal[]>([]);
  const fireworkAtRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const motionLevelRef = useRef(60);
  const qualityRef = useRef(65);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2700);
  }, []);

  const burst = useCallback((x: number, y: number, n = 55) => {
    if (reducedMotionRef.current || motionLevelRef.current === 0) return;
    const scale = Math.max(0.25, qualityRef.current / 100);
    const count = Math.floor(n * scale);
    const list = particlesRef.current;
    for (let i = 0; i < count && list.length < 900; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 1 + Math.random() * 4;
      list.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 30 + Math.random() * 50,
        max: 80,
        h: 35 + Math.random() * 35,
        r: 1 + Math.random() * 2,
      });
    }
  }, []);

  const launchFirework = useCallback(
    (x: number, y: number) => {
      const now = performance.now();
      if (now - fireworkAtRef.current < 850) return;
      fireworkAtRef.current = now;
      swarnaAudio.ensureContext();
      swarnaAudio.tone(170, 0.38, "sawtooth", 0.018);
      window.setTimeout(() => {
        burst(x, y, 72);
        swarnaAudio.tone(480, 0.36, "triangle", 0.03);
      }, 340);
    },
    [burst]
  );

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    motionLevelRef.current = motionLevel;
  }, [motionLevel]);

  useEffect(() => {
    qualityRef.current = particleQuality;
  }, [particleQuality]);

  // Restore saved mode and parse URL query (?module=) or #shagun= share payload
  useEffect(() => {
    const saved = loadSwarnaState();
    if (saved.mode === "dusk" || saved.mode === "midnight") {
      setSceneMode(saved.mode);
    }

    const handleUrlRoute = () => {
      const hash = window.location.hash;
      const shagunMatch = hash.match(/^#shagun=([^&]+)$/);
      if (shagunMatch) {
        try {
          const decoded = decodeShagunPayload(shagunMatch[1]);
          setSharedPayload(decoded);
          setActiveModule("greetings");
          showToast("A personal greeting is waiting behind the seal.");
          return;
        } catch {
          showToast("That greeting link is invalid or expired.");
        }
      }

      const params = new URLSearchParams(window.location.search);
      const modParam = params.get("module");
      if (
        modParam === "palace" ||
        modParam === "rangoli" ||
        modParam === "arcade" ||
        modParam === "greetings"
      ) {
        setActiveModule(modParam);
      }
    };

    handleUrlRoute();
    window.addEventListener("hashchange", handleUrlRoute);
    return () => window.removeEventListener("hashchange", handleUrlRoute);
  }, [showToast]);

  // Escape key closes modals/popovers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWishModalOpen(false);
        setSettingsOpen(false);
        setAwakeningOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Ambient Canvas 2D sparks/petals loop (paused on hidden tab or reduced motion)
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.8);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let last = performance.now();
    let raf = 0;

    const loop = (now: number) => {
      const dt = Math.min(2, (now - last) / 16.67 || 1);
      last = now;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (!reducedMotionRef.current && motionLevelRef.current > 0) {
        const particles = particlesRef.current;
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 0.045 * dt;
          p.vx *= 0.989;
          p.life -= dt;
          if (p.life <= 0) {
            particles.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = Math.max(0, p.life / p.max);
          ctx.fillStyle = `hsl(${p.h} 85% 65%)`;
          ctx.shadowBlur = 12;
          ctx.shadowColor = "#ffb83f";
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;

        const petals = petalsRef.current;
        const spawnChance = 0.012 * (motionLevelRef.current / 100);
        if (Math.random() < spawnChance && petals.length < 40) {
          petals.push({
            x: Math.random() * window.innerWidth,
            y: -5,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 0.7 + Math.random(),
            rot: Math.random() * 6,
            l: 400,
          });
        }
        for (let i = petals.length - 1; i >= 0; i--) {
          const p = petals[i];
          p.x += p.vx * dt + Math.sin(now / 600 + p.rot) * 0.25;
          p.y += p.vy * dt;
          p.l -= dt;
          ctx.globalAlpha = Math.min(1, p.l / 90);
          ctx.fillStyle = i % 2 ? "#e78639" : "#d65d69";
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + now / 1500);
          ctx.beginPath();
          ctx.ellipse(0, 0, 3, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          if (p.l <= 0 || p.y > window.innerHeight) {
            petals.splice(i, 1);
          }
        }
        ctx.globalAlpha = 1;
      }

      if (!document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    };

    const onVis = () => {
      if (!document.hidden) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const handleSelectModule = (mod: SwarnaModule) => {
    setActiveModule(mod);
    setSettingsOpen(false);
    if (typeof window !== "undefined") {
      if (mod === "palace" && window.location.search) {
        window.history.replaceState(null, "", "/");
      }
      window.scrollTo({
        top: 0,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    }
  };

  const handleSceneModeChange = (mode: SceneMode) => {
    setSceneMode(mode);
    saveSwarnaState({ mode });
  };

  const handleToggleSound = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    swarnaAudio.setMuted(nextMuted);
    if (!nextMuted) {
      swarnaAudio.tone(520, 0.16);
    }
  };

  const handleFestivalFinale = () => {
    swarnaAudio.ensureContext();
    swarnaAudio.bellSound();
    if (typeof window !== "undefined") {
      for (let i = 0; i < 7; i++) {
        window.setTimeout(() => {
          launchFirework(
            window.innerWidth * (0.2 + Math.random() * 0.65),
            window.innerHeight * (0.12 + Math.random() * 0.32)
          );
        }, i * 420);
      }
    }
    showToast("The palace celebrates with you.");
  };

  const handleReleaseWish = () => {
    const trimmed = wishText.trim();
    if (!trimmed) {
      showToast("Write a little wish first.");
      return;
    }
    if (saveWishLocal) {
      const saved = loadSwarnaState();
      saveSwarnaState({
        wishes: [...(saved.wishes || []), trimmed].slice(-10),
      });
    }
    setWishModalOpen(false);
    setWishText("");
    if (typeof window !== "undefined") {
      burst(window.innerWidth * 0.72, window.innerHeight * 0.38, 32);
    }
    showToast(
      saveWishLocal
        ? "Your wish rises; a copy stays on this device."
        : "Your wish is on its way."
    );
  };

  const handleTriggerAwakening = () => {
    swarnaAudio.ensureContext();
    swarnaAudio.bellSound();
    saveSwarnaState({ awake: true });
    if (typeof window !== "undefined") {
      for (let i = 0; i < 8; i++) {
        window.setTimeout(() => {
          swarnaAudio.tone(240 + i * 32, 0.25, "triangle", 0.035);
          burst(
            window.innerWidth * (0.35 + Math.random() * 0.3),
            window.innerHeight * (0.28 + Math.random() * 0.35),
            24
          );
        }, 160 + i * 180);
      }
    }
    window.setTimeout(() => setAwakeningOpen(false), 1200);
  };

  return (
    <div className="min-h-screen flex flex-col justify-between relative">
      {/* Shared non-blocking ambient FX Canvas */}
      <canvas
        ref={fxCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-20"
      />

      {/* Unified Top Bar */}
      <SwarnaTopBar
        activeRoute={activeModule}
        muted={muted}
        onToggleSound={handleToggleSound}
        onFestivalFinale={handleFestivalFinale}
        onToggleSettings={() => setSettingsOpen((o) => !o)}
        settingsOpen={settingsOpen}
        onBrandClick={() => handleSelectModule("palace")}
      />

      {/* Settings Popover */}
      {settingsOpen && (
        <aside
          aria-label="Experience settings"
          className="fixed z-50 right-4 sm:right-8 top-20 w-[min(300px,calc(100vw-32px))] rounded-2xl border border-gold/45 bg-royal-surface/95 backdrop-blur-xl p-5 shadow-2xl space-y-3.5"
        >
          <p className="text-[10px] tracking-[0.24em] uppercase text-gold/85">
            EXPERIENCE SETTINGS
          </p>
          <label className="flex items-center justify-between text-xs text-stone-200">
            Sound
            <input
              type="checkbox"
              checked={!muted}
              onChange={handleToggleSound}
              className="accent-[#dbb464]"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-stone-200">
            Motion
            <input
              type="range"
              min={0}
              max={100}
              value={motionLevel}
              onChange={(e) => setMotionLevel(Number(e.target.value))}
              className="accent-[#dbb464] w-32"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-stone-200">
            Particles
            <input
              type="range"
              min={20}
              max={100}
              value={particleQuality}
              onChange={(e) => setParticleQuality(Number(e.target.value))}
              className="accent-[#dbb464] w-32"
            />
          </label>
          <label className="flex items-center justify-between gap-3 text-xs text-stone-200">
            Festival sky
            <select
              value={sceneMode}
              onChange={(e) => handleSceneModeChange(e.target.value as SceneMode)}
              className="rounded-md border border-gold/30 bg-royal-bg px-2 py-1 text-xs text-[#f3ede2]"
            >
              <option value="midnight">Midnight</option>
              <option value="dusk">Golden dusk</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setSettingsOpen(false);
              setAwakeningOpen(true);
            }}
            className="w-full py-2 rounded-full border border-gold/40 bg-gold/10 hover:bg-gold/20 text-xs text-gold-light transition-colors"
          >
            Replay awakening
          </button>
        </aside>
      )}

      {/* Main Active Module */}
      <main className="flex-1 flex flex-col">
        {activeModule === "palace" && (
          <PalaceHero
            sceneMode={sceneMode}
            onSceneModeChange={handleSceneModeChange}
            reducedMotion={reducedMotion}
            onNavigateModule={handleSelectModule}
            onOpenWishModal={() => setWishModalOpen(true)}
            onBurst={burst}
            onLaunchFirework={launchFirework}
            onToast={showToast}
          />
        )}
        {activeModule === "rangoli" && (
          <RangoliStudio
            reducedMotion={reducedMotion}
            onSendToGreeting={(sym) => {
              setRangoliSymmetry(sym);
              setAutoIncludeRangoli(true);
              handleSelectModule("greetings");
              showToast("Your Rangoli is ready to include.");
            }}
            onToast={showToast}
          />
        )}
        {activeModule === "arcade" && (
          <FestivalArcade onBurst={burst} onToast={showToast} />
        )}
        {activeModule === "greetings" && (
          <RoyalGreetingStudio
            initialSharePayload={sharedPayload}
            rangoliSymmetry={rangoliSymmetry}
            autoIncludeRangoli={autoIncludeRangoli}
            onToast={showToast}
          />
        )}
      </main>

      {/* Unified Six-Item Floating Bottom Navigation Dock */}
      <FloatingDock
        activeRoute={activeModule}
        onSelectModule={handleSelectModule}
      />

      {/* Release a Wish Modal */}
      {wishModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wish-modal-title"
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 backdrop-blur-md p-4"
        >
          <div className="relative w-full max-w-md rounded-2xl border border-gold/50 bg-gradient-to-br from-[#231426] to-[#0d0814] p-7 shadow-2xl">
            <button
              type="button"
              onClick={() => setWishModalOpen(false)}
              aria-label="Close wish dialog"
              className="absolute right-5 top-5 text-xs uppercase tracking-widest text-stone-300 hover:text-gold-light"
            >
              Close ×
            </button>
            <p className="text-[10px] tracking-[0.24em] uppercase text-gold/85 mb-2">
              A WISH ON THE WIND
            </p>
            <h2
              id="wish-modal-title"
              className="font-serif text-3xl text-gold-light mb-2"
            >
              Release a wish.
            </h2>
            <p className="text-xs text-stone-300/85 leading-relaxed mb-4">
              Write a short wish. Save it on this device, or release it without
              saving.
            </p>
            <input
              type="text"
              maxLength={120}
              value={wishText}
              onChange={(e) => setWishText(e.target.value)}
              placeholder="A wish for the season…"
              className="w-full rounded-lg border border-gold/40 bg-royal-bg px-3.5 py-2.5 text-sm text-[#f3ede2] mb-3"
            />
            <label className="flex items-center gap-2 text-xs text-stone-200 mb-5 cursor-pointer">
              <input
                type="checkbox"
                checked={saveWishLocal}
                onChange={(e) => setSaveWishLocal(e.target.checked)}
                className="accent-[#dbb464]"
              />
              Save this wish on this device
            </label>
            <button
              type="button"
              onClick={handleReleaseWish}
              className="gold-pill-btn px-6 py-2.5 rounded-full text-xs font-semibold uppercase tracking-[0.12em]"
            >
              Release lantern
            </button>
          </div>
        </div>
      )}

      {/* Optional On-Demand Awakening Ceremony Modal */}
      {awakeningOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Diwali awakening ceremony"
          className="fixed inset-0 z-50 grid place-items-center bg-[radial-gradient(ellipse_at_center,#1b111c,#06050b_73%)] p-6"
        >
          <button
            type="button"
            onClick={() => setAwakeningOpen(false)}
            className="absolute right-6 top-6 text-xs uppercase tracking-[0.18em] text-stone-300 hover:text-gold-light"
          >
            Skip ceremony
          </button>
          <div className="text-center max-w-lg">
            <div className="text-3xl text-gold mb-4">✦</div>
            <p className="text-[10px] tracking-[0.28em] uppercase text-gold/85 mb-3">
              A ROYAL NIGHT OF LIGHT
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl gold-gradient-text mb-4">
              Where Light Becomes a Celebration
            </h2>
            <p className="text-xs tracking-[0.08em] text-stone-300/85 leading-relaxed mb-7">
              Awaken the Royal Festival. Touch the flame to illuminate the
              palace.
            </p>
            <button
              type="button"
              onClick={handleTriggerAwakening}
              className="gold-pill-btn px-7 py-3 rounded-full text-xs font-semibold uppercase tracking-[0.14em]"
            >
              Touch the flame
            </button>
          </div>
        </div>
      )}

      {/* Live Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed z-50 left-1/2 bottom-24 -translate-x-1/2 px-5 py-2.5 rounded-full border border-gold/60 bg-royal-surface/95 text-xs text-gold-light shadow-xl transition-all duration-300 pointer-events-none ${
          toastMessage ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
        }`}
      >
        {toastMessage}
      </div>
    </div>
  );
}
