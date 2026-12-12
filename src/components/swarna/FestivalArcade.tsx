"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { swarnaAudio } from "./audio";
import { loadSwarnaState, saveSwarnaState } from "./storage";

interface FestivalArcadeProps {
  onBurst: (x: number, y: number, count?: number) => void;
  onToast: (message: string) => void;
}

interface Card {
  r: number;
  s: string;
}

const SUITS = ["♠", "♥", "♣", "♦"];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

function rankName(r: number): string {
  if (r === 11) return "J";
  if (r === 12) return "Q";
  if (r === 13) return "K";
  if (r === 14) return "A";
  return String(r);
}

function createShuffledDeck(): Card[] {
  const arr = SUITS.flatMap((s) => RANKS.map((r) => ({ r, s })));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function evaluateHand(hand: Card[]) {
  const vals = hand.map((c) => c.r).sort((a, b) => b - a);
  const flush = hand.every((c) => c.s === hand[0].s);
  const uniq = Array.from(new Set(vals));
  const straight =
    uniq.length === 3 &&
    (vals[0] - vals[2] === 2 ||
      (vals[0] === 14 && vals[1] === 3 && vals[2] === 2));
  const top = vals[0] === 14 && vals[1] === 3 ? 3 : vals[0];
  const groups: Record<number, number> = {};
  for (const v of vals) groups[v] = (groups[v] || 0) + 1;
  const pair = Object.keys(groups).find((k) => groups[Number(k)] === 2);
  const trio = Object.keys(groups).find((k) => groups[Number(k)] === 3);

  if (trio) return { rank: 6, tie: [Number(trio)], name: "Trail" };
  if (straight && flush) return { rank: 5, tie: [top], name: "Pure Sequence" };
  if (straight) return { rank: 4, tie: [top], name: "Sequence" };
  if (flush) return { rank: 3, tie: vals, name: "Color" };
  if (pair) {
    const kicker = vals.find((v) => v !== Number(pair)) || 0;
    return { rank: 2, tie: [Number(pair), kicker], name: "Pair" };
  }
  return { rank: 1, tie: vals, name: "High Card" };
}

function compareHands(a: Card[], b: Card[]): number {
  const x = evaluateHand(a);
  const y = evaluateHand(b);
  if (x.rank !== y.rank) return x.rank > y.rank ? 1 : -1;
  for (let i = 0; i < Math.max(x.tie.length, y.tie.length); i++) {
    const xv = x.tie[i] || 0;
    const yv = y.tie[i] || 0;
    if (xv !== yv) return xv > yv ? 1 : -1;
  }
  return 0;
}

export function FestivalArcade({ onBurst, onToast }: FestivalArcadeProps) {
  const skyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flameCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerRef = useRef<number | null>(null);

  const skyStateRef = useRef({
    run: false,
    paused: false,
    score: 0,
    hp: 3,
    wave: 1,
    enemies: [] as { x: number; y: number; r: number; v: number; hp: number }[],
    shots: [] as { x: number; y: number; tx: number; ty: number; life: number }[],
    timer: 0,
    best: 0,
  });

  const flameStateRef = useRef({
    run: false,
    paused: false,
    time: 0,
    oil: [100, 100, 100, 100, 100],
    lit: [1, 1, 1, 1, 1],
    ghee: 3,
    shield: 0,
    shieldX: 0,
    best: 0,
  });

  const [skyHud, setSkyHud] = useState("Score 0 · Integrity 3");
  const [flameHud, setFlameHud] = useState("Time 0s · 5 flames · Ghee 3");

  // Royal Cards state
  const [balance, setBalance] = useState(5000);
  const [pot, setPot] = useState(0);
  const [userHand, setUserHand] = useState<Card[]>([]);
  const [aiHand, setAiHand] = useState<Card[]>([]);
  const [showAi, setShowAi] = useState(false);
  const [cardState, setCardState] = useState<"idle" | "betting" | "result">("idle");
  const [cardMessage, setCardMessage] = useState(
    "Trail › Pure sequence › Sequence › Color › Pair › High card. A-2-3 is low; Q-K-A is high."
  );

  const balanceRef = useRef(5000);
  const potRef = useRef(0);
  const cardStateRef = useRef<"idle" | "betting" | "result">("idle");
  const userHandRef = useRef<Card[]>([]);
  const aiHandRef = useRef<Card[]>([]);

  const pauseGames = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    skyStateRef.current.run = false;
    skyStateRef.current.paused = false;
    flameStateRef.current.run = false;
    flameStateRef.current.paused = false;
  }, []);

  useEffect(() => {
    const saved = loadSwarnaState();
    skyStateRef.current.best = saved.skyBest || 0;
    flameStateRef.current.best = saved.flameBest || 0;
    const initialBal = Number(saved.coinBalance) || 5000;
    balanceRef.current = initialBal;
    setBalance(initialBal);
    setSkyHud(`Score 0 · Integrity 3 · Best ${saved.skyBest || 0}`);
    setFlameHud(`Time 0s · 5 flames · Ghee 3 · Best ${saved.flameBest || 0}s`);

    const onVisibility = () => {
      if (document.hidden) pauseGames();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      pauseGames();
    };
  }, [pauseGames]);

  const prepCanvas = (canvas: HTMLCanvasElement | null) => {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  };

  // --- Sky Guardian ---
  const tickSky = useCallback(() => {
    const g = skyStateRef.current;
    if (!g.run) return;
    const stage = prepCanvas(skyCanvasRef.current);
    if (!stage) return;
    const { ctx, w, h } = stage;

    g.timer++;
    if (g.timer % 34 === 0) {
      const n = Math.min(4, 1 + Math.floor(g.score / 100));
      for (let k = 0; k < n; k++) {
        g.enemies.push({
          x: Math.random() * w,
          y: -10 - k * 16,
          r: 8 + Math.random() * 6,
          v: 0.7 + Math.random() * 0.7 + g.wave * 0.08,
          hp: 1,
        });
      }
    }

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#0a0712";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#dbb464";
    ctx.fillRect(0, h - 15, w, 3);
    ctx.fillStyle = "#e8bd6a";
    ctx.fillRect(w * 0.37, h - 28, w * 0.26, 13);

    for (const e of g.enemies) {
      e.y += e.v;
      ctx.fillStyle = "#7b6c88";
      ctx.shadowBlur = 12;
      ctx.shadowColor = "#b6a0c6";
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (e.y > h - 24) {
        g.hp--;
        e.y = h + 20;
      }
    }
    g.enemies = g.enemies.filter((e) => e.y < h + 10);

    for (const s of g.shots) {
      s.x += (s.tx - s.x) * 0.22;
      s.y += (s.ty - s.y) * 0.22;
      s.life--;
      ctx.strokeStyle = "#ffcf68";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x, s.y + 7);
      ctx.stroke();

      if (Math.hypot(s.x - s.tx, s.y - s.ty) < 10 || s.life < 0) {
        for (const e of g.enemies) {
          if (Math.hypot(e.x - s.tx, e.y - s.ty) < 55) {
            e.hp--;
            if (e.hp <= 0) {
              e.y = h + 50;
              g.score += 25;
            }
          }
        }
        s.life = -1;
        if (typeof window !== "undefined") {
          onBurst(s.tx + window.innerWidth * 0.2, s.ty + window.innerHeight * 0.35, 14);
        }
      }
    }
    g.shots = g.shots.filter((s) => s.life >= 0);

    const wave = 1 + Math.floor(g.score / 100);
    g.wave = wave;
    setSkyHud(`Score ${g.score} · Integrity ${g.hp} · Wave ${wave} · Best ${g.best}`);

    if (g.hp <= 0) {
      g.run = false;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      g.best = Math.max(g.best, g.score);
      saveSwarnaState({ skyBest: g.best });
      setSkyHud(`Score ${g.score} · Integrity 0 · Best ${g.best}`);
      onToast(`The palace rests. Your score: ${g.score}`);
    }
  }, [onBurst, onToast]);

  const startSky = () => {
    pauseGames();
    const g = skyStateRef.current;
    g.run = true;
    g.paused = false;
    g.score = 0;
    g.hp = 3;
    g.wave = 1;
    g.enemies = [];
    g.shots = [];
    g.timer = 0;
    tickSky();
    timerRef.current = window.setInterval(tickSky, 50);
  };

  const pauseSky = () => {
    const g = skyStateRef.current;
    if (g.run) {
      g.run = false;
      g.paused = true;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      onToast("Sky Guardian paused.");
    } else if (g.paused) {
      g.run = true;
      g.paused = false;
      timerRef.current = window.setInterval(tickSky, 50);
      onToast("Sky Guardian resumed.");
    }
  };

  const chakriSky = () => {
    const g = skyStateRef.current;
    if (!g.run) return;
    for (let k = 0; k < 3; k++) {
      const e = g.enemies[k];
      if (e) {
        e.y = 999;
        g.score += 25;
      }
    }
    if (typeof window !== "undefined") {
      onBurst(window.innerWidth * 0.4, window.innerHeight * 0.45, 35);
    }
    onToast("Sudarshan Chakri!");
  };

  const handleSkyPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = skyStateRef.current;
    if (!g.run || !skyCanvasRef.current) return;
    const rect = skyCanvasRef.current.getBoundingClientRect();
    g.shots.push({
      x: rect.width / 2,
      y: rect.height - 25,
      tx: e.clientX - rect.left,
      ty: e.clientY - rect.top,
      life: 45,
    });
    swarnaAudio.tone(250, 0.15, "triangle", 0.025);
  };

  // --- Eternal Flame ---
  const tickFlame = useCallback(() => {
    const g = flameStateRef.current;
    if (!g.run) return;
    const stage = prepCanvas(flameCanvasRef.current);
    if (!stage) return;
    const { ctx, w, h } = stage;

    g.time++;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#100c1a";
    ctx.fillRect(0, 0, w, h);

    const gust =
      0.7 + Math.sin(g.time / 6) * 0.6 + (g.time > 100 ? Math.random() * 0.5 : 0);
    ctx.fillStyle = "#8ab2ba";
    ctx.globalAlpha = 0.45;
    ctx.fillRect(10, 12, Math.min(w - 20, gust * 65), 3);
    ctx.globalAlpha = 1;

    g.lit.forEach((on, i) => {
      const px = w * (0.12 + i * 0.19);
      const py = h * 0.68;
      if (on) {
        g.oil[i] -= 0.07;
        const drag = g.shield > 0 && Math.abs(px - g.shieldX) < 55 ? 0.18 : 1;
        g.oil[i] -= gust * 0.025 * drag;
        if (g.oil[i] <= 0) {
          g.lit[i] = 0;
          return;
        }
        ctx.fillStyle = "#b67a36";
        ctx.beginPath();
        ctx.ellipse(px, py, 22, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffb733";
        ctx.beginPath();
        ctx.ellipse(px, py - 15 - Math.random() * 3, 5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        if (Math.random() < 0.025 * gust * drag) {
          ctx.fillStyle = "#91bac8";
          ctx.beginPath();
          ctx.arc(Math.random() * w, Math.random() * h, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = "#694d39";
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    if (g.shield > 0) g.shield--;
    if (g.time % 70 === 0 && Math.random() < 0.5 && g.ghee < 5) g.ghee++;
    const count = g.lit.filter(Boolean).length;
    const secs = Math.floor(g.time / 10);
    setFlameHud(`Time ${secs}s · ${count} flames · Ghee ${g.ghee} · Best ${g.best}s`);

    if (!count) {
      g.run = false;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      g.best = Math.max(g.best, secs);
      saveSwarnaState({ flameBest: g.best });
      onToast(`The last flame rests. You kept them for ${secs} seconds.`);
    }
  }, [onToast]);

  const startFlame = () => {
    pauseGames();
    const g = flameStateRef.current;
    g.run = true;
    g.paused = false;
    g.time = 0;
    g.oil = [100, 100, 100, 100, 100];
    g.lit = [1, 1, 1, 1, 1];
    g.ghee = 3;
    g.shield = 0;
    tickFlame();
    timerRef.current = window.setInterval(tickFlame, 100);
  };

  const pauseFlame = () => {
    const g = flameStateRef.current;
    if (g.run) {
      g.run = false;
      g.paused = true;
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      onToast("Eternal Flame paused.");
    } else if (g.paused) {
      g.run = true;
      g.paused = false;
      timerRef.current = window.setInterval(tickFlame, 100);
      onToast("Eternal Flame resumed.");
    }
  };

  const shieldFlame = () => {
    const g = flameStateRef.current;
    if (!g.run || !flameCanvasRef.current) return;
    g.shield = 35;
    g.shieldX = flameCanvasRef.current.getBoundingClientRect().width / 2;
    onToast("Golden Kavach raised.");
  };

  const handleFlamePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const g = flameStateRef.current;
    if (!g.run || !flameCanvasRef.current) return;
    const rect = flameCanvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const i = Math.round((x / rect.width - 0.12) / 0.19);
    if (i >= 0 && i < 5 && !g.lit[i] && g.ghee > 0) {
      g.lit[i] = 1;
      g.oil[i] = 65;
      g.ghee--;
      onToast("A diya is lit again.");
    } else {
      g.shield = 22;
      g.shieldX = x;
    }
  };

  // --- Royal Cards ---
  const syncCardState = (nextBal: number, nextPot: number) => {
    balanceRef.current = nextBal;
    potRef.current = nextPot;
    setBalance(nextBal);
    setPot(nextPot);
    saveSwarnaState({ coinBalance: nextBal });
  };

  const finishCards = (by: "userFold" | "aiFold" | "show") => {
    if (cardStateRef.current !== "betting") return;
    cardStateRef.current = "result";
    setCardState("result");
    setShowAi(true);

    const cmp = compareHands(userHandRef.current, aiHandRef.current);
    let nextBal = balanceRef.current;
    const currentPot = potRef.current;
    let result = "";

    if (by === "userFold") {
      result = "You folded; the Diwan takes the pot.";
    } else if (by === "aiFold") {
      nextBal += currentPot;
      result = `The Diwan folded; you take ${currentPot} virtual coins.`;
    } else if (cmp > 0) {
      nextBal += currentPot;
      result = `Your ${evaluateHand(userHandRef.current).name} wins ${currentPot} virtual coins.`;
      if (typeof window !== "undefined") {
        onBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 28);
      }
    } else if (cmp < 0) {
      result = `The Diwan's ${evaluateHand(aiHandRef.current).name} wins ${currentPot} virtual coins.`;
    } else {
      nextBal += currentPot;
      result = "A tie—pot returned to you.";
    }

    setCardMessage(result);
    syncCardState(nextBal, 0);
    swarnaAudio.tone(cmp >= 0 ? 720 : 260, 0.35, "sine", 0.04);

    window.setTimeout(() => {
      cardStateRef.current = "idle";
      setCardState("idle");
    }, 1200);
  };

  const aiMove = () => {
    if (cardStateRef.current !== "betting") return;
    const strength = evaluateHand(aiHandRef.current).rank;
    const call = 25;
    const p = 0.22 + strength * 0.1 + Math.random() * 0.16;
    if (Math.random() > p && strength < 4) {
      finishCards("aiFold");
      return;
    }
    if (balanceRef.current < call) {
      finishCards("show");
      return;
    }
    syncCardState(balanceRef.current - call, potRef.current + call);
  };

  const dealCards = () => {
    if (cardStateRef.current === "betting") {
      onToast("Complete the current hand first.");
      return;
    }
    if (balanceRef.current < 50) {
      onToast("Use Free reset to start again.");
      return;
    }
    const d = createShuffledDeck();
    const u = d.slice(0, 3);
    const a = d.slice(3, 6);
    userHandRef.current = u;
    aiHandRef.current = a;
    setUserHand(u);
    setAiHand(a);
    setShowAi(false);
    cardStateRef.current = "betting";
    setCardState("betting");
    syncCardState(balanceRef.current - 50, 100);
    setCardMessage("A 50-coin ante is in. Choose Blind or Seen, then raise, fold, or show.");
    swarnaAudio.tone(330, 0.18, "triangle", 0.025);
    aiMove();
  };

  const handleCardAction = (action: "blind" | "seen" | "raise" | "fold" | "show") => {
    if (cardStateRef.current !== "betting") {
      onToast("Deal a hand first.");
      return;
    }
    if (action === "fold") {
      finishCards("userFold");
      return;
    }
    if (action === "show") {
      finishCards("show");
      return;
    }
    const cost = action === "raise" ? 100 : action === "seen" ? 50 : 25;
    if (balanceRef.current < cost) {
      onToast("Not enough coins for that move.");
      return;
    }
    syncCardState(balanceRef.current - cost, potRef.current + cost);
    if (
      action === "raise" &&
      Math.random() < 0.5 &&
      evaluateHand(aiHandRef.current).rank >= 3
    ) {
      const c = Math.min(cost, balanceRef.current);
      syncCardState(balanceRef.current - c, potRef.current + c);
    }
    aiMove();
    if (cardStateRef.current === "betting") {
      setCardMessage(
        `${
          action === "blind" ? "Blind play" : action === "seen" ? "Seen play" : "Raise"
        } · your ${evaluateHand(userHandRef.current).name} · pot ${potRef.current}`
      );
      if (Math.random() < 0.28) finishCards("show");
    }
  };

  const resetCoins = () => {
    if (balanceRef.current < 1) {
      syncCardState(5000, 0);
      onToast("A fair free reset: 5,000 virtual coins.");
    } else {
      onToast("Your balance is still in play.");
    }
  };

  return (
    <section
      aria-label="Festival Arcade"
      className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 pb-36"
    >
      <div className="max-w-3xl pb-6 border-b border-gold/25 mb-8">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85 mb-2">
          MODULE 03 · THE FESTIVAL ARCADE
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl gold-gradient-text mb-3">
          Play beneath the palace sky.
        </h1>
        <p className="text-sm text-stone-300/85 leading-relaxed font-light">
          Three independent royal challenges, with clear rules and local best
          scores. No real-money betting, purchases, or prizes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Game 1: Sky Guardian */}
        <article className="royal-card rounded-2xl p-5 flex flex-col min-h-[410px]">
          <h2 className="font-serif text-2xl text-gold-light">Sky Guardian</h2>
          <p className="text-[10px] tracking-[0.16em] uppercase text-gold/75 mb-2">
            Agni-Astra · Sky of Ayodhya
          </p>
          <p className="text-xs text-stone-300/80 leading-relaxed">
            Aim and tap to launch a protective burst. Keep the descending shadow
            orbs from reaching the palace.
          </p>

          <div className="relative flex-1 min-h-[175px] my-3.5 rounded-xl border border-gold/25 bg-[#07060d] overflow-hidden">
            <canvas
              ref={skyCanvasRef}
              width={520}
              height={220}
              onPointerDown={handleSkyPointerDown}
              className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
            />
            <div className="absolute top-2.5 left-3 z-10 text-[10px] tracking-wide text-gold-light bg-royal-bg/75 px-2 py-0.5 rounded">
              {skyHud}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-2.5">
            <button
              type="button"
              onClick={startSky}
              className="px-3 py-1.5 rounded-full border border-gold/45 bg-gold/10 hover:bg-gold/20 text-[10px] uppercase tracking-wider text-gold-light"
            >
              Start / Restart
            </button>
            <button
              type="button"
              onClick={pauseSky}
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-gold/50 text-[10px] uppercase tracking-wider text-stone-200"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={chakriSky}
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-gold/50 text-[10px] uppercase tracking-wider text-stone-200"
            >
              Chakri
            </button>
          </div>
          <p className="text-[11px] text-stone-400">
            Tap the sky to launch a firework burst. Three impacts end the round.
          </p>
        </article>

        {/* Game 2: Eternal Flame */}
        <article className="royal-card rounded-2xl p-5 flex flex-col min-h-[410px]">
          <h2 className="font-serif text-2xl text-gold-light">Eternal Flame</h2>
          <p className="text-[10px] tracking-[0.16em] uppercase text-gold/75 mb-2">
            Akhand Jyoti · Guardian of the Flame
          </p>
          <p className="text-xs text-stone-300/80 leading-relaxed">
            Protect five lamps from gusts and rain. Move the shield and tap an
            unlit diya to refill its oil.
          </p>

          <div className="relative flex-1 min-h-[175px] my-3.5 rounded-xl border border-gold/25 bg-[#07060d] overflow-hidden">
            <canvas
              ref={flameCanvasRef}
              width={520}
              height={220}
              onPointerDown={handleFlamePointerDown}
              className="absolute inset-0 w-full h-full touch-none cursor-pointer"
            />
            <div className="absolute top-2.5 left-3 z-10 text-[10px] tracking-wide text-gold-light bg-royal-bg/75 px-2 py-0.5 rounded">
              {flameHud}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-2.5">
            <button
              type="button"
              onClick={startFlame}
              className="px-3 py-1.5 rounded-full border border-gold/45 bg-gold/10 hover:bg-gold/20 text-[10px] uppercase tracking-wider text-gold-light"
            >
              Start / Restart
            </button>
            <button
              type="button"
              onClick={pauseFlame}
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-gold/50 text-[10px] uppercase tracking-wider text-stone-200"
            >
              Pause
            </button>
            <button
              type="button"
              onClick={shieldFlame}
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-gold/50 text-[10px] uppercase tracking-wider text-stone-200"
            >
              Gust shield
            </button>
          </div>
          <p className="text-[11px] text-stone-400">
            Keep at least one flame lit. Time survived is your score.
          </p>
        </article>

        {/* Game 3: Royal Cards */}
        <article className="royal-card rounded-2xl p-5 flex flex-col min-h-[410px]">
          <h2 className="font-serif text-2xl text-gold-light">Royal Cards</h2>
          <p className="text-[10px] tracking-[0.16em] uppercase text-gold/75 mb-2">
            Shagun Royale · Two-player challenge
          </p>
          <p className="text-xs text-stone-300/80 leading-relaxed">
            One hand each against the Royal Diwan. Virtual coins only. Best hand
            wins; ties return the pot.
          </p>

          <div className="relative flex-1 min-h-[175px] my-3.5 rounded-xl border border-gold/25 bg-[#07060d] overflow-hidden flex items-center justify-center p-3">
            <div className="absolute top-2.5 left-3 z-10 text-[10px] tracking-wide text-gold-light bg-royal-bg/75 px-2 py-0.5 rounded">
              Balance {balance.toLocaleString()} · Pot {pot.toLocaleString()} ·{" "}
              {cardState.toUpperCase()}
            </div>

            {userHand.length === 0 ? (
              <div className="text-center font-serif text-xl text-gold-light pt-4">
                ♠ &nbsp; ♥ &nbsp; ♣ &nbsp; ♦
                <div className="font-sans text-[10px] text-stone-400 mt-1">
                  Two-player challenge · no real stakes
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-6">
                {userHand.map((c, idx) => (
                  <div
                    key={`u-${idx}`}
                    className={`w-11 h-16 rounded-md border border-gold bg-gradient-to-br from-[#fff3d5] to-[#dfc38e] flex items-center justify-center font-serif text-sm font-semibold shadow ${
                      c.s === "♥" || c.s === "♦" ? "text-[#9b2633]" : "text-[#1d2e28]"
                    }`}
                  >
                    {rankName(c.r)}
                    {c.s}
                  </div>
                ))}
                <span className="text-[9px] tracking-widest text-gold/80 px-1">
                  VS DIWAN
                </span>
                {aiHand.map((c, idx) => (
                  <div
                    key={`a-${idx}`}
                    className={`w-11 h-16 rounded-md border border-gold flex items-center justify-center font-serif text-sm font-semibold shadow ${
                      showAi
                        ? `bg-gradient-to-br from-[#fff3d5] to-[#dfc38e] ${
                            c.s === "♥" || c.s === "♦"
                              ? "text-[#9b2633]"
                              : "text-[#1d2e28]"
                          }`
                        : "bg-gradient-to-br from-[#571629] to-[#2b0c18] text-gold-light"
                    }`}
                  >
                    {showAi ? `${rankName(c.r)}${c.s}` : "✦"}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2">
            <button
              type="button"
              onClick={dealCards}
              className="px-3 py-1.5 rounded-full border border-gold/45 bg-gold/10 hover:bg-gold/20 text-[10px] uppercase tracking-wider text-gold-light"
            >
              Deal
            </button>
            <button
              type="button"
              onClick={() =>
                cardState === "idle" || cardState === "result"
                  ? dealCards()
                  : onToast("Finish the round before dealing again.")
              }
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-gold/50 text-[10px] uppercase tracking-wider text-stone-200"
            >
              Next round
            </button>
            <button
              type="button"
              onClick={resetCoins}
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:border-gold/50 text-[10px] uppercase tracking-wider text-stone-200"
            >
              Free reset
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {(["blind", "seen", "raise", "fold", "show"] as const).map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => handleCardAction(act)}
                className="px-2.5 py-1 rounded-full border border-gold/25 bg-royal-bg/70 hover:border-gold/60 text-[10px] uppercase tracking-wider text-stone-200"
              >
                {act === "show" ? "Showdown" : act}
              </button>
            ))}
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed">
            {cardMessage}
          </p>
        </article>
      </div>
    </section>
  );
}
