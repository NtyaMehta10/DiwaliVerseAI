"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { swarnaAudio } from "./audio";
import { loadSwarnaState, saveSwarnaState } from "./storage";
import type { SceneMode, SwarnaModule } from "./types";

interface PalaceHeroProps {
  sceneMode: SceneMode;
  onSceneModeChange: (mode: SceneMode) => void;
  reducedMotion: boolean;
  onNavigateModule: (mod: SwarnaModule) => void;
  onOpenWishModal: () => void;
  onBurst: (x: number, y: number, count?: number) => void;
  onLaunchFirework: (x: number, y: number) => void;
  onToast: (message: string) => void;
}

export function PalaceHero({
  sceneMode,
  onSceneModeChange,
  reducedMotion,
  onNavigateModule,
  onOpenWishModal,
  onBurst,
  onLaunchFirework,
  onToast,
}: PalaceHeroProps) {
  const [diyaCount, setDiyaCount] = useState(11);
  const [eventDate, setEventDate] = useState("");
  const [countdownText, setCountdownText] = useState("Set a date");
  const [micActive, setMicActive] = useState(false);
  const [windTilt, setWindTilt] = useState(false);
  const [parallaxStyle, setParallaxStyle] = useState<React.CSSProperties>({});
  const [mahaPulse, setMahaPulse] = useState(false);

  const courtyardRef = useRef<HTMLElement | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micRafRef = useRef<number>(0);

  useEffect(() => {
    const saved = loadSwarnaState();
    if (typeof saved.lit === "number" && saved.lit > 0) {
      setDiyaCount(saved.lit);
    }
    if (saved.eventDate) {
      setEventDate(saved.eventDate);
    }
  }, []);

  useEffect(() => {
    const updateCountdown = () => {
      if (!eventDate) {
        setCountdownText("Set a date");
        return;
      }
      const ms = Date.parse(eventDate) - Date.now();
      if (Number.isNaN(ms)) {
        setCountdownText("Set a date");
        return;
      }
      if (ms <= 0) {
        setCountdownText("The moment is here");
        return;
      }
      const days = Math.floor(ms / 86400000);
      const hrs = Math.floor((ms % 86400000) / 3600000);
      const mins = Math.floor((ms % 3600000) / 60000);
      setCountdownText(`${days}d ${hrs}h ${mins}m`);
    };

    updateCountdown();
    const id = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(id);
  }, [eventDate]);

  useEffect(() => {
    return () => {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
      if (micRafRef.current) {
        cancelAnimationFrame(micRafRef.current);
      }
    };
  }, []);

  const handleEventDateChange = (val: string) => {
    setEventDate(val);
    saveSwarnaState({ eventDate: val });
  };

  const handleIgniteMaha = () => {
    swarnaAudio.ensureContext();
    swarnaAudio.bellSound();
    setMahaPulse(true);
    const next = diyaCount + 1;
    setDiyaCount(next);
    saveSwarnaState({ lit: next, awake: true });
    if (typeof window !== "undefined") {
      onBurst(window.innerWidth * 0.68, window.innerHeight * 0.52, 48);
    }
    onToast("The central diya burns brighter.");
    window.setTimeout(() => setMahaPulse(false), 2000);
  };

  const handleExplorePalace = () => {
    courtyardRef.current?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const handleFlowerOffer = () => {
    if (typeof window !== "undefined") {
      onBurst(window.innerWidth * 0.5, window.innerHeight * 0.7, 20);
    }
    swarnaAudio.tone(840, 0.18, "sine", 0.025);
    onToast("A flower joins the offering.");
  };

  const handleBell = () => {
    swarnaAudio.bellSound();
    onToast("A temple chime resonates across the courtyard.");
  };

  const handleRekindle = () => {
    const next = diyaCount + 1;
    setDiyaCount(next);
    saveSwarnaState({ lit: next });
    if (typeof window !== "undefined") {
      onBurst(window.innerWidth * 0.55, window.innerHeight * 0.66, 22);
    }
    swarnaAudio.tone(370, 0.2, "triangle", 0.025);
    onToast("A fresh diya has been kindled.");
  };

  const handleSimulateWind = () => {
    setWindTilt(true);
    onToast("A warm evening breeze sweeps the lamps.");
    window.setTimeout(() => setWindTilt(false), 1200);
  };

  const handleSimulateClap = () => {
    if (typeof window !== "undefined") {
      onLaunchFirework(window.innerWidth * 0.7, window.innerHeight * 0.24);
    }
    onToast("A golden rocket answers.");
  };

  const handleMicToggle = async () => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      cancelAnimationFrame(micRafRef.current);
      setMicActive(false);
      onToast("Microphone is off.");
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      onToast("Mic needs HTTPS or localhost; use the wind and clap controls.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      const ctx = swarnaAudio.ensureContext();
      if (!ctx) {
        onToast("Audio context unavailable on this device.");
        return;
      }
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let prev = 0;
      let lastClap = 0;

      const readMic = () => {
        if (!micStreamRef.current) return;
        analyser.getByteTimeDomainData(data);
        let energy = 0;
        for (let i = 0; i < data.length; i++) {
          const z = (data[i] - 128) / 128;
          energy += z * z;
        }
        energy /= data.length;
        if (energy > prev * 2.8 && energy > 0.045 && Date.now() - lastClap > 1100) {
          lastClap = Date.now();
          handleSimulateClap();
        }
        prev = prev * 0.88 + energy * 0.12;
        micRafRef.current = requestAnimationFrame(readMic);
      };
      readMic();
      setMicActive(true);
      onToast("Mic on. Audio stays on this device.");
    } catch {
      onToast("Microphone permission was not granted.");
    }
  };

  const handleParallaxMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || window.innerWidth < 800) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setParallaxStyle({
      transform: `translate3d(${x * -10}px, ${y * -8}px, 0)`,
      transition: "transform 180ms ease-out",
    });
  };

  const handleParallaxLeave = () => {
    setParallaxStyle({
      transform: "translate3d(0, 0, 0)",
      transition: "transform 450ms ease-out",
    });
  };

  return (
    <div
      className={`w-full transition-[filter] duration-700 ${
        sceneMode === "dusk" ? "brightness-110 saturate-[0.88]" : ""
      }`}
    >
      {/* Above-the-fold Royal Palace Hero matching approved Stitch mockup */}
      <section
        aria-label="Swarna Deepotsav Palace Hero"
        className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-4 sm:pt-8 pb-24 lg:min-h-[calc(100vh-84px)] flex items-center"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 pt-2 pb-4 lg:pb-8 z-20">
            <p className="text-[11px] tracking-[0.28em] uppercase text-gold/85 font-medium mb-4">
              A LIVING PALACE OF LIGHT
            </p>
            <h1 className="font-serif text-[44px] sm:text-[54px] xl:text-[58px] leading-[1.03] tracking-[0.02em] font-semibold gold-gradient-text mb-4">
              SWARNA
              <br />
              DEEPOTSAV
            </h1>
            <h2 className="font-serif text-[15px] sm:text-[17px] tracking-[0.28em] uppercase text-stone-200/90 mb-6">
              THE ROYAL ATELIER
            </h2>
            <p className="text-[14px] leading-[1.68] text-stone-300/85 max-w-[400px] mb-8 font-light">
              An extraordinary celebration of light. Enter a living palace of
              golden flames, timeless artistry, royal festivities, and wishes
              made luminous.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 mb-7">
              <button
                type="button"
                onClick={() => onNavigateModule("rangoli")}
                className="gold-pill-btn px-6 py-3 rounded-full text-[11px] font-semibold tracking-[0.12em] uppercase transition-all"
              >
                ENTER THE ROYAL CELEBRATION
              </button>
              <button
                type="button"
                onClick={handleExplorePalace}
                className="px-6 py-3 rounded-full border border-white/20 bg-white/[0.02] hover:bg-white/[0.07] hover:border-gold/50 text-[11px] font-medium tracking-[0.12em] uppercase text-stone-200 transition-all"
              >
                EXPLORE THE PALACE
              </button>
            </div>

            <p className="text-[10px] tracking-[0.26em] uppercase text-stone-400/80">
              A LITTLE LIGHT. A THOUSAND POSSIBILITIES.
            </p>
          </div>

          {/* Right Illuminated Royal Palace Archway */}
          <div
            className="lg:col-span-7 relative flex items-center justify-center lg:justify-end"
            onPointerMove={handleParallaxMove}
            onPointerLeave={handleParallaxLeave}
          >
            <div
              style={parallaxStyle}
              className={`relative w-full max-w-[720px] aspect-[16/11] rounded-t-[200px] sm:rounded-t-[260px] overflow-hidden border-t border-x border-gold/15 bg-gradient-to-b from-[#170e26] via-[#130b1e] to-[#0a0610] shadow-[0_0_90px_rgba(219,180,100,0.12)] ${
                windTilt ? "rotate-[0.6deg]" : ""
              }`}
            >
              <svg
                aria-label="Illuminated Royal Palace Archway with Marigold Garlands and Glowing Diyas"
                className="w-full h-full"
                role="img"
                viewBox="0 0 800 560"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <radialGradient id="sanctumGlow" cx="50%" cy="62%" r="48%">
                    <stop offset="0%" stopColor="#ffcf70" stopOpacity="0.55" />
                    <stop offset="45%" stopColor="#c9852c" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#130b1e" stopOpacity="0" />
                  </radialGradient>
                  <linearGradient id="goldArch" x1="0%" x2="0%" y1="0%" y2="100%">
                    <stop offset="0%" stopColor="#f7dfa0" />
                    <stop offset="50%" stopColor="#d4a34d" />
                    <stop offset="100%" stopColor="#7c5722" />
                  </linearGradient>
                  <linearGradient id="pillarGrad" x1="0%" x2="100%" y1="0%" y2="0%">
                    <stop offset="0%" stopColor="#5e4119" />
                    <stop offset="50%" stopColor="#e4ba6a" />
                    <stop offset="100%" stopColor="#543915" />
                  </linearGradient>
                  <radialGradient id="flameCore" cx="50%" cy="65%" r="50%">
                    <stop offset="0%" stopColor="#fff8d6" />
                    <stop offset="45%" stopColor="#ffb838" />
                    <stop offset="100%" stopColor="#ff6a00" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="mandalaGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#ffd57a" stopOpacity="0.45" />
                    <stop offset="60%" stopColor="#e09a38" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#e09a38" stopOpacity="0" />
                  </radialGradient>
                  <g id="palaceDiya">
                    <ellipse
                      cx="0"
                      cy="0"
                      fill="#8b5c1c"
                      rx="11"
                      ry="4.5"
                      stroke="#e5b865"
                      strokeWidth="0.8"
                    />
                    <path d="M -11 0 Q 0 11 11 0 Z" fill="#5e3b0e" />
                    <circle
                      cx="0"
                      cy="-12"
                      fill="url(#flameCore)"
                      opacity="0.65"
                      r="14"
                    />
                    <path
                      className="diya-flame"
                      d="M 0 -22 Q 5 -12 0 -4 Q -5 -12 0 -22 Z"
                      fill="#ffcf5c"
                    />
                  </g>
                </defs>

                {/* Ambient Sanctum Glow */}
                <rect fill="url(#sanctumGlow)" height="560" width="800" />

                {/* Subtle Night Sky Stars */}
                <circle cx="150" cy="70" fill="#f7dfa0" opacity="0.6" r="1.2" />
                <circle cx="640" cy="55" fill="#f7dfa0" opacity="0.5" r="1.5" />
                <circle cx="400" cy="40" fill="#f7dfa0" opacity="0.7" r="1" />

                {/* Outer Royal Archway Frame */}
                <path
                  d="M 90 520 L 90 250 Q 90 95 400 95 Q 710 95 710 250 L 710 520"
                  fill="none"
                  stroke="url(#goldArch)"
                  strokeWidth="10"
                />
                <path
                  d="M 112 520 L 112 255 Q 112 118 400 118 Q 688 118 688 255 L 688 520"
                  fill="none"
                  opacity="0.8"
                  stroke="url(#goldArch)"
                  strokeWidth="3"
                />

                {/* Upper Palace Galleries & Windows */}
                <path
                  d="M 170 215 Q 170 155 230 155 Q 290 155 290 215 Z"
                  fill="#231630"
                  stroke="url(#goldArch)"
                  strokeWidth="2.5"
                />
                <path
                  d="M 355 185 Q 355 120 400 120 Q 445 120 445 185 Z"
                  fill="#2c1c3b"
                  stroke="url(#goldArch)"
                  strokeWidth="3"
                />
                <path
                  d="M 510 215 Q 510 155 570 155 Q 630 155 630 215 Z"
                  fill="#231630"
                  stroke="url(#goldArch)"
                  strokeWidth="2.5"
                />

                {/* Balustrades & Pillars */}
                <rect
                  fill="#1b1128"
                  height="65"
                  stroke="url(#goldArch)"
                  strokeWidth="1.5"
                  width="135"
                  x="115"
                  y="290"
                />
                <rect
                  fill="#1b1128"
                  height="65"
                  stroke="url(#goldArch)"
                  strokeWidth="1.5"
                  width="135"
                  x="550"
                  y="290"
                />
                <rect fill="url(#pillarGrad)" height="230" width="22" x="235" y="215" />
                <rect fill="url(#pillarGrad)" height="230" width="22" x="543" y="215" />

                {/* Inner Sanctum Arch */}
                <path
                  d="M 255 445 L 255 305 Q 255 205 400 205 Q 545 205 545 305 L 545 445"
                  fill="#140c1f"
                  stroke="url(#goldArch)"
                  strokeWidth="8"
                />
                <path
                  d="M 275 445 L 275 310 Q 275 225 400 225 Q 525 225 525 310 L 525 445"
                  fill="none"
                  stroke="url(#goldArch)"
                  strokeWidth="2.5"
                />

                {/* Sanctum Steps */}
                <polygon
                  fill="#b78639"
                  opacity="0.85"
                  points="240,445 560,445 585,465 215,465"
                />
                <polygon
                  fill="#8f6525"
                  opacity="0.85"
                  points="215,465 585,465 615,488 185,488"
                />
                <polygon
                  fill="#6b4a19"
                  opacity="0.9"
                  points="185,488 615,488 645,512 155,512"
                />

                {/* Courtyard Floor */}
                <polygon
                  fill="#191026"
                  opacity="0.9"
                  points="50,560 110,485 690,485 750,560"
                  stroke="#8f6525"
                  strokeWidth="1"
                />

                {/* Marigold Garlands */}
                <g>
                  <path
                    d="M 145 135 Q 400 185 655 135"
                    fill="none"
                    stroke="#2d5a27"
                    strokeLinecap="round"
                    strokeWidth="7"
                  />
                  <path
                    d="M 145 135 Q 400 185 655 135"
                    fill="none"
                    stroke="#e87a14"
                    strokeDasharray="2 16"
                    strokeLinecap="round"
                    strokeWidth="11"
                  />
                  <path
                    d="M 145 135 Q 400 185 655 135"
                    fill="none"
                    stroke="#ffb72b"
                    strokeDasharray="1 17"
                    strokeLinecap="round"
                    strokeWidth="6"
                  />
                  <path
                    d="M 155 185 Q 400 245 645 185"
                    fill="none"
                    stroke="#2d5a27"
                    strokeLinecap="round"
                    strokeWidth="6"
                  />
                  <path
                    d="M 155 185 Q 400 245 645 185"
                    fill="none"
                    stroke="#e87a14"
                    strokeDasharray="2 15"
                    strokeLinecap="round"
                    strokeWidth="10"
                  />
                  <path
                    d="M 155 185 Q 400 245 645 185"
                    fill="none"
                    stroke="#ffb72b"
                    strokeDasharray="1 16"
                    strokeLinecap="round"
                    strokeWidth="5"
                  />
                  <line
                    stroke="#2d5a27"
                    strokeWidth="5"
                    x1="188"
                    x2="188"
                    y1="205"
                    y2="440"
                  />
                  <line
                    stroke="#e87a14"
                    strokeDasharray="2 15"
                    strokeLinecap="round"
                    strokeWidth="10"
                    x1="188"
                    x2="188"
                    y1="205"
                    y2="440"
                  />
                  <line
                    stroke="#2d5a27"
                    strokeWidth="5"
                    x1="612"
                    x2="612"
                    y1="205"
                    y2="440"
                  />
                  <line
                    stroke="#e87a14"
                    strokeDasharray="2 15"
                    strokeLinecap="round"
                    strokeWidth="10"
                    x1="612"
                    x2="612"
                    y1="205"
                    y2="440"
                  />
                </g>

                {/* Glowing Diyas along Balcony, Steps & Courtyard */}
                <g>
                  {[450, 485, 520, 555, 590].map((x) => (
                    <use key={`b-${x}`} href="#palaceDiya" x={x} y={348} />
                  ))}
                  {[220, 255, 290, 325, 360, 395].map((x) => (
                    <use key={`s-${x}`} href="#palaceDiya" x={x} y={425} />
                  ))}
                  {[150, 200, 250, 300, 500, 550, 600, 650].map((x) => (
                    <use key={`c-${x}`} href="#palaceDiya" x={x} y={485} />
                  ))}
                </g>

                {/* Hero Foreground Center Diya with Mandala Sunburst */}
                <g
                  transform="translate(400, 495)"
                  className={mahaPulse ? "opacity-100" : ""}
                >
                  <circle cx="0" cy="0" fill="url(#mandalaGlow)" r={mahaPulse ? 98 : 85} />
                  <circle
                    cx="0"
                    cy="0"
                    fill="none"
                    opacity="0.55"
                    r="56"
                    stroke="#f3c96b"
                    strokeDasharray="3 6"
                    strokeWidth="1"
                  />
                  <ellipse
                    cx="0"
                    cy="8"
                    fill="#8f5c1a"
                    rx="34"
                    ry="12"
                    stroke="#f5d586"
                    strokeWidth="1.5"
                  />
                  <path d="M -34 8 Q 0 36 34 8 Z" fill="#5e3a0c" />
                  <circle
                    cx="0"
                    cy="-22"
                    fill="url(#flameCore)"
                    opacity="0.85"
                    r="32"
                  />
                  <path
                    className="diya-flame"
                    d="M 0 -46 Q 13 -20 0 -2 Q -13 -20 0 -46 Z"
                    fill="#ffd978"
                  />
                  <path
                    className="diya-flame"
                    d="M 0 -36 Q 6 -18 0 -6 Q -6 -18 0 -36 Z"
                    fill="#fff9e2"
                  />
                </g>
              </svg>

              {/* Interactive hotspot over central Maha Diya */}
              <button
                type="button"
                onClick={handleIgniteMaha}
                aria-label="Ignite the central diya"
                title="Ignite the central diya"
                className="absolute bottom-[6%] left-1/2 -translate-x-1/2 w-24 h-24 rounded-full bg-transparent cursor-pointer"
              />

              {/* "Release a wish" Pill Button */}
              <button
                type="button"
                onClick={onOpenWishModal}
                className="absolute bottom-5 sm:bottom-6 right-5 sm:right-6 px-5 py-2 rounded-full border border-white/20 bg-royal-bg/80 backdrop-blur-md hover:bg-royal-surface hover:border-gold/50 text-[12px] tracking-[0.04em] text-stone-200 shadow-lg transition-all"
              >
                Release a wish
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Courtyard Rituals, Atelier Overview & Interactive Puja Thali */}
      <section
        ref={courtyardRef}
        aria-label="Courtyard rituals and creative ateliers"
        className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-10 pb-36 space-y-16"
      >
        {/* Block 1: Little rituals, lasting light */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85 mb-2">
                THE CELEBRATION, YOURS TO SHAPE
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#f3ede2]">
                Little rituals, lasting light.
              </h2>
            </div>
            <p className="text-sm text-stone-300/80 max-w-sm leading-relaxed font-light">
              Explore art, play, traditions, and thoughtful greetings inside a
              palace built for the festival.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between min-h-[230px]">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  FESTIVAL LIGHT TELEMETRY
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  A courtyard, glowing.
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed">
                  Our celebration counter blends a festival baseline with the
                  diyas you kindle in this browser.
                </p>
              </div>
              <div className="mt-5">
                <div className="font-serif text-4xl text-gold-light">
                  {diyaCount}
                </div>
                <p className="text-[10px] tracking-[0.14em] uppercase text-stone-400 mt-1">
                  Diyas kindled in this browser
                </p>
              </div>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between min-h-[230px]">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  YOUR FESTIVAL MOMENT
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Choose the hour.
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed">
                  A gentle countdown to a date you choose—no assumed auspicious
                  time.
                </p>
              </div>
              <div className="mt-4 space-y-3">
                <div className="font-serif text-2xl sm:text-3xl text-gold-light">
                  {countdownText}
                </div>
                <input
                  type="datetime-local"
                  value={eventDate}
                  onChange={(e) => handleEventDateChange(e.target.value)}
                  aria-label="Choose celebration date"
                  className="w-full rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2 text-xs text-[#f3ede2]"
                />
              </div>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between min-h-[230px]">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  CHANGE THE ATMOSPHERE
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Two festival skies.
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed">
                  Shift the palace atmosphere between honeyed golden dusk and
                  deep midnight royal night.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={() => onSceneModeChange("dusk")}
                  className={`px-4 py-2 rounded-full text-xs border transition-colors ${
                    sceneMode === "dusk"
                      ? "border-gold bg-gold/20 text-gold-light"
                      : "border-gold/30 bg-white/[0.03] text-stone-200 hover:border-gold/60"
                  }`}
                >
                  Golden dusk
                </button>
                <button
                  type="button"
                  onClick={() => onSceneModeChange("midnight")}
                  className={`px-4 py-2 rounded-full text-xs border transition-colors ${
                    sceneMode === "midnight"
                      ? "border-gold bg-gold/20 text-gold-light"
                      : "border-gold/30 bg-white/[0.03] text-stone-200 hover:border-gold/60"
                  }`}
                >
                  Midnight
                </button>
              </div>
            </article>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />

        {/* Block 2: Explore the Atelier */}
        <div>
          <div className="mb-8">
            <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85 mb-2">
              THE PALACE AT YOUR FINGERTIPS
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#f3ede2]">
              Explore the atelier.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  01 / CREATE
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Royal Rangoli Studio
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-6">
                  Draw in rotational symmetry, bloom a procedural mandala, and
                  save your festival artwork.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateModule("rangoli")}
                className="self-start px-5 py-2.5 rounded-full border border-gold/40 bg-white/[0.03] hover:bg-gold/15 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors"
              >
                Open the atelier ↗
              </button>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  02 / PLAY
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Festival Arcade
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-6">
                  Three royal challenges—Sky Guardian, Eternal Flame, and Royal
                  Cards—with local best scores.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateModule("arcade")}
                className="self-start px-5 py-2.5 rounded-full border border-gold/40 bg-white/[0.03] hover:bg-gold/15 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors"
              >
                Enter the arcade ↗
              </button>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  03 / SHARE
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Royal Greeting Studio
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-6">
                  Compose a personal Shagun greeting with an animated wax-seal
                  envelope, Magic Share Link, or 4K PNG.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateModule("greetings")}
                className="self-start px-5 py-2.5 rounded-full border border-gold/40 bg-white/[0.03] hover:bg-gold/15 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors"
              >
                Compose a greeting ↗
              </button>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  04 / DISCOVER
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Learn Hub
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-6">
                  Walk through the five days of Diwali, regional traditions, and
                  an interactive festival knowledge quiz.
                </p>
              </div>
              <Link
                href="/learn"
                className="self-start px-5 py-2.5 rounded-full border border-gold/40 bg-white/[0.03] hover:bg-gold/15 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors"
              >
                Explore Learn Hub ↗
              </Link>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between md:col-span-1 lg:col-span-2">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  05 / LAUGH
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Meme Studio
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-6 max-w-xl">
                  Share the lighter side of the festival with multilingual
                  captions about family, sweets, and celebration prep—no account
                  required.
                </p>
              </div>
              <Link
                href="/dashboard/memes"
                className="self-start px-5 py-2.5 rounded-full border border-gold/40 bg-white/[0.03] hover:bg-gold/15 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors"
              >
                Open Meme Studio ↗
              </Link>
            </article>
          </div>
        </div>

        <div className="h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />

        {/* Block 3: Interactive Puja Thali */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85 mb-2">
                A DIGITAL OFFERING
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#f3ede2]">
                Interactive puja thali.
              </h2>
            </div>
            <p className="text-sm text-stone-300/80 max-w-sm leading-relaxed font-light">
              A playful, browser-based gesture inspired by the objects of a
              thali—not a substitute for a real ritual.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  THE OFFERING
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Gather a little light.
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-5">
                  Tap a flower for a petal offering, ring the bell for a soft
                  synthesized chime, or kindle a diya.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleFlowerOffer}
                  className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-xs text-stone-200 transition-colors"
                >
                  Offer a flower ✿
                </button>
                <button
                  type="button"
                  onClick={handleBell}
                  className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-xs text-stone-200 transition-colors"
                >
                  Ring the bell ♫
                </button>
                <button
                  type="button"
                  onClick={handleRekindle}
                  className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-xs text-stone-200 transition-colors"
                >
                  Rekindle a diya
                </button>
              </div>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  THE BREEZE
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Mic magic, optional.
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-5">
                  Audio is processed locally only. Microphone stays off until
                  you enable it.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleMicToggle}
                  className={`px-3.5 py-2 rounded-full border text-xs transition-colors ${
                    micActive
                      ? "border-gold bg-gold/20 text-gold-light"
                      : "border-gold/30 bg-white/[0.03] hover:border-gold/70 text-stone-200"
                  }`}
                >
                  {micActive ? "Mic magic is on" : "Enable mic magic"}
                </button>
                <button
                  type="button"
                  onClick={handleSimulateWind}
                  className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-xs text-stone-200 transition-colors"
                >
                  Simulate wind
                </button>
                <button
                  type="button"
                  onClick={handleSimulateClap}
                  className="px-3.5 py-2 rounded-full border border-gold/30 bg-white/[0.03] hover:border-gold/70 text-xs text-stone-200 transition-colors"
                >
                  Simulate clap
                </button>
              </div>
            </article>

            <article className="royal-card rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold/80 mb-2">
                  A SKY FOR WISHES
                </p>
                <h3 className="font-serif text-2xl text-gold-light mb-2">
                  Release a lantern.
                </h3>
                <p className="text-xs text-stone-300/80 leading-relaxed mb-5">
                  Write a wish to keep in this browser, or simply let it rise
                  without saving.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenWishModal}
                className="self-start px-5 py-2.5 rounded-full border border-gold/40 bg-white/[0.03] hover:bg-gold/15 text-[11px] uppercase tracking-[0.12em] text-gold-light transition-colors"
              >
                Release a wish ↗
              </button>
            </article>
          </div>
        </div>

        <footer className="pt-8 text-center text-[10px] tracking-[0.16em] uppercase text-stone-400/75">
          SWARNA DEEPOTSAV · AETHON LABS · ALL WISHES STAY ON YOUR DEVICE
        </footer>
      </section>
    </div>
  );
}
