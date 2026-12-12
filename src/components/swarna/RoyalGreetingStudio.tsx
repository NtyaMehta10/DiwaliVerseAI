"use client";

import { useEffect, useState } from "react";
import { swarnaAudio } from "./audio";
import { encodeShagunPayload, loadSwarnaState } from "./storage";
import type { GreetingTheme, ShagunPayload } from "./types";

const PRESET_BLESSINGS = [
  "May your home glow with joy, love and a thousand little lights.",
  "Wishing you a Diwali filled with warmth, wonder and new beginnings.",
  "May the light of this season bring peace, abundance and hope.",
];

const ENVELOPE_BG: Record<GreetingTheme, string> = {
  crimson: "linear-gradient(140deg, #741c32, #390c1d 70%)",
  midnight: "linear-gradient(140deg, #161c38, #090d1c)",
  emerald: "linear-gradient(140deg, #145548, #082c2b)",
  ivory: "linear-gradient(140deg, #ddc89b, #a78c62)",
};

const CARDFACE_BG: Record<GreetingTheme, string> = {
  crimson: "linear-gradient(150deg, #f8ead0, #e7d0a1)",
  midnight: "linear-gradient(150deg, #f3e5c4, #c5b28c)",
  emerald: "linear-gradient(150deg, #f5e7c6, #e1c995)",
  ivory: "linear-gradient(150deg, #fff5de, #ead9b2)",
};

interface RoyalGreetingStudioProps {
  initialSharePayload: ShagunPayload | null;
  rangoliSymmetry: number;
  autoIncludeRangoli: boolean;
  onToast: (message: string) => void;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function loadImageAsync(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function RoyalGreetingStudio({
  initialSharePayload,
  rangoliSymmetry,
  autoIncludeRangoli,
  onToast,
}: RoyalGreetingStudioProps) {
  const [sender, setSender] = useState("");
  const [recipient, setRecipient] = useState("");
  const [blessingChoice, setBlessingChoice] = useState<string>(PRESET_BLESSINGS[0]);
  const [customBlessing, setCustomBlessing] = useState("");
  const [denomination, setDenomination] = useState<101 | 501 | 1001>(501);
  const [theme, setTheme] = useState<GreetingTheme>("crimson");
  const [includeRangoli, setIncludeRangoli] = useState(false);
  const [envelopeOpen, setEnvelopeOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [hasSavedRangoli, setHasSavedRangoli] = useState(false);

  useEffect(() => {
    const saved = loadSwarnaState();
    setHasSavedRangoli(Boolean(saved.rangoli));
  }, []);

  useEffect(() => {
    if (autoIncludeRangoli) {
      const saved = loadSwarnaState();
      setHasSavedRangoli(Boolean(saved.rangoli));
      setIncludeRangoli(true);
    }
  }, [autoIncludeRangoli]);

  useEffect(() => {
    if (!initialSharePayload) return;
    setSender(initialSharePayload.s);
    setRecipient(initialSharePayload.r);
    setBlessingChoice("custom");
    setCustomBlessing(initialSharePayload.b);
    setTheme(initialSharePayload.t);
    setDenomination(initialSharePayload.c);
    setEnvelopeOpen(false);
  }, [initialSharePayload]);

  const activeBlessing =
    blessingChoice === "custom"
      ? customBlessing.trim() || PRESET_BLESSINGS[0]
      : blessingChoice;

  const displayRecipient = (() => {
    const trimmed = recipient.trim() || "Dear friend";
    return trimmed.startsWith("Dear") ? trimmed : `Dear ${trimmed}`;
  })();

  const displaySender = (() => {
    const trimmed = sender.trim();
    return trimmed ? `With love, ${trimmed}` : "With love";
  })();

  const handleToggleSeal = () => {
    setEnvelopeOpen((prev) => !prev);
    swarnaAudio.tone(260, 0.15, "sawtooth", 0.025);
    window.setTimeout(() => swarnaAudio.bellSound(), 380);
  };

  const handleOpenEnvelope = () => {
    setEnvelopeOpen(true);
    swarnaAudio.bellSound();
  };

  const handleReplayEnvelope = () => {
    setEnvelopeOpen(false);
    window.setTimeout(() => setEnvelopeOpen(true), 180);
    swarnaAudio.tone(540, 0.22, "triangle", 0.025);
  };

  const handleShareLink = async () => {
    const saved = loadSwarnaState();
    const payload: ShagunPayload = {
      v: 1,
      s: sender.slice(0, 50),
      r: recipient.slice(0, 50),
      b: activeBlessing.slice(0, 240),
      t: theme,
      c: denomination,
      g:
        includeRangoli && saved.rangoli
          ? {
              kind: "procedural",
              seed: saved.seed || Math.floor(Math.random() * 1e9),
              symmetry: rangoliSymmetry,
              theme,
            }
          : null,
    };

    const hash = `#shagun=${encodeShagunPayload(payload)}`;
    if (hash.length > 1900) {
      onToast(
        "That greeting is too large for a share link. Download the PNG instead."
      );
      return;
    }

    const baseUrl = `${window.location.origin}/`;
    const url = `${baseUrl}${hash}`;
    window.history.replaceState(null, "", `/${hash}`);
    try {
      await navigator.clipboard.writeText(url);
      onToast("Magic share link copied.");
    } catch {
      onToast("Magic share link added to the address bar.");
    }
  };

  const drawExport = async (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) => {
    const paletteMap: Record<GreetingTheme, [string, string, string]> = {
      crimson: ["#3b101c", "#841d35", "#f0cd79"],
      midnight: ["#090c1b", "#25304b", "#f2d38d"],
      emerald: ["#082a27", "#176250", "#f1d28b"],
      ivory: ["#c2a77b", "#f0e0bf", "#78532c"],
    };
    const colors = paletteMap[theme];
    const scale = w / 3840;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, colors[0]);
    grad.addColorStop(0.55, colors[1]);
    grad.addColorStop(1, colors[0]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * Math.PI * 2;
      const r = 780 * scale;
      ctx.fillStyle = `${colors[2]}44`;
      ctx.beginPath();
      ctx.arc(
        w / 2 + Math.cos(a) * r,
        h / 2 + Math.sin(a) * r,
        (3 + (i % 4)) * scale,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.strokeStyle = colors[2];
    ctx.lineWidth = 10 * scale;
    ctx.strokeRect(72 * scale, 72 * scale, w - 144 * scale, h - 144 * scale);
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(95 * scale, 95 * scale, w - 190 * scale, h - 190 * scale);

    ctx.textAlign = "center";
    ctx.fillStyle = colors[2];
    ctx.font = `${Math.round(44 * scale)}px Georgia, serif`;
    ctx.fillText("✦  SWARNA DEEPOTSAV  ✦", w / 2, 310 * scale);

    ctx.font = `${Math.round(26 * scale)}px Inter, Arial, sans-serif`;
    ctx.fillText("A FESTIVAL BLESSING", w / 2, 390 * scale);

    ctx.fillStyle = theme === "ivory" ? "#3b2314" : "#fff0d4";
    ctx.font = `${Math.round(72 * scale)}px Georgia, serif`;
    ctx.fillText(displayRecipient, w / 2, 690 * scale);

    ctx.fillStyle = theme === "ivory" ? "#4b301d" : "#fff3db";
    ctx.font = `${Math.round(42 * scale)}px Georgia, serif`;
    const lines = wrapText(ctx, activeBlessing, 1300 * scale);
    const lineH = 66 * scale;
    lines.slice(0, 5).forEach((line, i) => {
      ctx.fillText(line, w / 2, 850 * scale + i * lineH);
    });

    const saved = loadSwarnaState();
    if (includeRangoli && saved.rangoli) {
      try {
        const img = await loadImageAsync(saved.rangoli);
        ctx.save();
        ctx.globalAlpha = 0.88;
        const size = 220 * scale;
        ctx.drawImage(img, w / 2 - size / 2, h - 540 * scale, size, size);
        ctx.restore();
      } catch {
        // Ignore Rangoli draw failure if corrupted.
      }
    }

    ctx.fillStyle = colors[2];
    ctx.font = `${Math.round(34 * scale)}px Inter, Arial, sans-serif`;
    ctx.fillText(`✦  ${denomination}  ✦`, w / 2, h - 300 * scale);

    ctx.fillStyle = theme === "ivory" ? "#4b301d" : "#f3dfb8";
    ctx.font = `${Math.round(32 * scale)}px Georgia, serif`;
    ctx.fillText(displaySender, w / 2, h - 210 * scale);

    ctx.font = `${Math.round(20 * scale)}px Inter, Arial, sans-serif`;
    ctx.fillText("May light find its way to your home.", w / 2, h - 145 * scale);
  };

  const downloadBlob = (blob: Blob, filename: string) => {
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const handleDownloadCard = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 3840;
      canvas.height = 2160;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      await drawExport(ctx, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("PNG failed"))),
          "image/png"
        )
      );
      downloadBlob(blob, "swarna-deepotsav-royal-card-4k.png");
      onToast("Your 4K Royal Card is ready.");
    } catch {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = 1920;
        canvas.height = 1080;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        await drawExport(ctx, canvas.width, canvas.height);
        const blob = await new Promise<Blob>((resolve, reject) =>
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("PNG failed"))),
            "image/png"
          )
        );
        downloadBlob(blob, "swarna-deepotsav-card.png");
        onToast("Saved a lighter PNG for this device.");
      } catch {
        onToast("Could not export on this device. Try a smaller message.");
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <section
      aria-label="Royal Greeting Studio"
      className="relative z-10 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 pb-36"
    >
      <div className="max-w-3xl pb-6 border-b border-gold/25 mb-8">
        <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85 mb-2">
          MODULE 04 · THE ROYAL GREETING STUDIO
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl gold-gradient-text mb-3">
          A greeting, made yours.
        </h1>
        <p className="text-sm text-stone-300/85 leading-relaxed font-light">
          Compose a keepsake for someone you love. The share link contains only
          the details you choose and is encoded in the URL hash; it is never
          sent to a server.
        </p>
      </div>

      <div className="royal-card rounded-2xl p-4 sm:p-7 grid grid-cols-1 lg:grid-cols-[350px_1fr] gap-8 items-start">
        {/* Form column with strict min-w-0 containment for mobile */}
        <form
          onSubmit={(e) => e.preventDefault()}
          className="grid gap-3.5 min-w-0 w-full"
        >
          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90 min-w-0">
            Your name
            <input
              type="text"
              maxLength={50}
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="Sender name"
              className="w-full min-w-0 rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2.5 text-xs text-[#f3ede2] normal-case"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90 min-w-0">
            Recipient name
            <input
              type="text"
              maxLength={50}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Recipient name"
              className="w-full min-w-0 rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2.5 text-xs text-[#f3ede2] normal-case"
            />
          </label>

          <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90 min-w-0">
            Blessing
            <select
              value={blessingChoice}
              onChange={(e) => setBlessingChoice(e.target.value)}
              className="w-full min-w-0 max-w-full rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2.5 text-xs text-[#f3ede2] normal-case"
            >
              {PRESET_BLESSINGS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              <option value="custom">Write a custom blessing…</option>
            </select>
          </label>

          {blessingChoice === "custom" && (
            <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90 min-w-0">
              Your blessing
              <textarea
                maxLength={240}
                rows={3}
                value={customBlessing}
                onChange={(e) => setCustomBlessing(e.target.value)}
                placeholder="Write a blessing"
                className="w-full min-w-0 rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2.5 text-xs text-[#f3ede2] normal-case resize-y"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3 min-w-0">
            <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90 min-w-0">
              Symbolic Shagun
              <select
                value={denomination}
                onChange={(e) =>
                  setDenomination(Number(e.target.value) as 101 | 501 | 1001)
                }
                className="w-full min-w-0 rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2.5 text-xs text-[#f3ede2] normal-case"
              >
                <option value={101}>101</option>
                <option value={501}>501</option>
                <option value={1001}>1001</option>
              </select>
            </label>

            <label className="grid gap-1.5 text-[11px] tracking-[0.08em] uppercase text-gold-light/90 min-w-0">
              Theme
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as GreetingTheme)}
                className="w-full min-w-0 rounded-lg border border-gold/30 bg-royal-bg/90 px-3 py-2.5 text-xs text-[#f3ede2] normal-case"
              >
                <option value="crimson">Royal Crimson</option>
                <option value="midnight">Midnight Gold</option>
                <option value="emerald">Emerald Heritage</option>
                <option value="ivory">Ivory Palace</option>
              </select>
            </label>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-stone-200 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={includeRangoli}
              onChange={(e) => setIncludeRangoli(e.target.checked)}
              className="accent-[#dbb464] rounded"
            />
            Include my Rangoli
          </label>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={handleOpenEnvelope}
              className="gold-pill-btn px-5 py-2.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.1em]"
            >
              Open the envelope
            </button>
            <button
              type="button"
              onClick={handleReplayEnvelope}
              className="px-4 py-2.5 rounded-full border border-white/20 bg-white/[0.03] hover:border-gold/50 text-[11px] uppercase tracking-[0.1em] text-stone-200"
            >
              Replay
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownloadCard}
              className="px-4 py-2 rounded-full border border-gold/40 bg-gold/10 hover:bg-gold/20 text-[11px] text-gold-light disabled:opacity-50"
            >
              {exporting ? "Preparing your card…" : "Download 4K Royal Card"}
            </button>
            <button
              type="button"
              onClick={handleShareLink}
              className="px-4 py-2 rounded-full border border-white/20 bg-white/[0.03] hover:border-gold/50 text-[11px] text-stone-200"
            >
              Generate Magic Share Link
            </button>
          </div>

          <p className="text-[11px] text-stone-400 leading-relaxed pt-1">
            Coins are symbolic only. Your design stays on this device unless you
            share the URL.
          </p>
        </form>

        {/* Live 3D Envelope Preview */}
        <div
          className="min-h-[430px] flex items-center justify-center min-w-0"
          style={{ perspective: "1000px" }}
        >
          <div
            style={{ background: ENVELOPE_BG[theme] }}
            className={`swarna-envelope ${
              envelopeOpen ? "open" : ""
            } w-full max-w-[520px] min-h-[350px] rounded-md px-5 sm:px-9 pt-12 pb-8 text-center`}
          >
            <button
              type="button"
              onClick={handleToggleSeal}
              aria-label="Break the wax seal"
              className={`absolute z-[4] top-[32%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full border-2 border-[#f4d790] bg-[radial-gradient(circle_at_35%_28%,#fff0aa,#cb8c2e_50%,#75401b)] text-[#5a2d17] grid place-items-center text-xl shadow-[0_0_24px_rgba(255,200,83,0.35)] transition-all duration-500 ${
                envelopeOpen ? "scale-75 rotate-12 opacity-35" : "hover:scale-105"
              }`}
            >
              ✦
            </button>

            <div
              style={{ background: CARDFACE_BG[theme] }}
              className="swarna-cardface relative z-[2] text-[#341a20] min-h-[250px] px-6 sm:px-8 pt-10 pb-7 shadow-[0_12px_28px_rgba(9,3,11,0.45)]"
            >
              <p className="text-[10px] tracking-[0.24em] uppercase text-[#9d7538] mb-2">
                A FESTIVAL BLESSING
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#742338] mb-3 break-words">
                {displayRecipient}
              </h2>
              <p className="font-serif text-sm sm:text-base leading-relaxed text-[#503326] mb-4 break-words">
                {activeBlessing}
              </p>
              <div className="text-xl text-[#b58236] tracking-[0.22em] my-2">
                {includeRangoli && hasSavedRangoli
                  ? "✿ ✦ Rangoli ✦ ✿"
                  : "✿ ✦ ✿"}
              </div>
              <p className="text-[11px] tracking-[0.12em] uppercase text-[#503326] mt-4">
                {displaySender}
              </p>
              <div className="absolute right-4 bottom-3.5 w-11 h-11 rounded-full border border-[#bd8a36] bg-[radial-gradient(circle_at_30%_20%,#fff1b5,#d59a39_65%,#8e5721)] grid place-items-center font-serif text-xs text-[#5d330c]">
                {denomination}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
