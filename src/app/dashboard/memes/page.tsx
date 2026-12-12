"use client";

import { useState } from "react";
import { MessageSquare, RefreshCw, Upload, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const CATEGORIES = ["Family", "Relatives", "Sweets", "Fireworks", "Preparation"];
const LANGUAGES = ["English", "Hinglish", "Gujarati", "Marathi"];
const STYLES = ["Relatable", "Sarcastic", "Wholesome", "Desi"];

const CAPTION_BANK: Record<string, string> = {
  Family:
    "When everyone agrees to start Diwali cleaning at 8 AM and it is now 2 PM.",
  Relatives:
    "When relatives ask about your career plans and you just want more Soan Papdi.",
  Sweets:
    "Me watching the same Soan Papdi box complete its fourth diplomatic tour of the city.",
  Fireworks:
    "Holding the fuljhadi at maximum arm length like a royal ceremonial torch.",
  Preparation:
    "Untangling last year's fairy lights requires more patience than a five-day festival.",
};

export default function MemeStudioPage() {
  const [loading, setLoading] = useState(false);
  const [caption, setCaption] = useState<string | null>(null);

  const [category, setCategory] = useState(CATEGORIES[0]);
  const [language, setLanguage] = useState(LANGUAGES[0]);
  const [style, setStyle] = useState(STYLES[0]);

  const handleGenerateCaption = () => {
    setLoading(true);
    window.setTimeout(() => {
      const base =
        CAPTION_BANK[category] ||
        "When relatives ask about your career plans and you just want more Soan Papdi.";
      setCaption(base);
      setLoading(false);
    }, 650);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10">
      <div className="space-y-3 pb-6 border-b border-gold/25">
        <div className="text-gold/85 text-[11px] tracking-[0.26em] uppercase font-medium flex items-center gap-2">
          <MessageSquare className="w-4 h-4" /> Meme Studio
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl gold-gradient-text">
          Share the Laughter
        </h1>
        <p className="text-sm text-stone-300/85 font-light max-w-2xl">
          Generate festive captions about family, sweets, and celebration
          prep—ready to preview and share without signing in.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Editor Configuration */}
        <div className="lg:col-span-5 royal-card rounded-2xl p-6 space-y-7">
          <div className="space-y-3">
            <Label className="text-gold-light/90 text-[11px] uppercase tracking-[0.18em]">
              1. Topic
            </Label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-4 py-2 rounded-full text-xs border transition-all ${
                    category === c
                      ? "bg-gold/15 border-gold text-gold-light"
                      : "border-white/15 bg-royal-bg/70 hover:border-gold/40 text-stone-300"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-gold-light/90 text-[11px] uppercase tracking-[0.18em]">
              2. Language
            </Label>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLanguage(l)}
                  className={`px-4 py-2 rounded-full text-xs border transition-all ${
                    language === l
                      ? "bg-gold/15 border-gold text-gold-light"
                      : "border-white/15 bg-royal-bg/70 hover:border-gold/40 text-stone-300"
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-gold-light/90 text-[11px] uppercase tracking-[0.18em]">
              3. Style
            </Label>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStyle(s)}
                  className={`px-4 py-2 rounded-full text-xs border transition-all ${
                    style === s
                      ? "bg-gold/15 border-gold text-gold-light"
                      : "border-white/15 bg-royal-bg/70 hover:border-gold/40 text-stone-300"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="w-full py-3.5 rounded-full gold-pill-btn text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-60"
            onClick={handleGenerateCaption}
            disabled={loading}
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <RefreshCw className="w-4 h-4 animate-spin" /> Crafting…
              </span>
            ) : (
              "Generate Caption"
            )}
          </button>
        </div>

        {/* Output Preview */}
        <div className="lg:col-span-7">
          <div className="h-full min-h-[460px] royal-card rounded-2xl p-6 sm:p-8 flex flex-col items-center justify-center">
            <div className="w-full max-w-md aspect-square bg-[#120c1c] border border-gold/25 rounded-xl overflow-hidden flex flex-col relative shadow-2xl">
              <div className="flex-1 bg-gradient-to-b from-royal-card/70 to-royal-bg flex flex-col items-center justify-center p-6 text-center relative">
                <Upload className="w-8 h-8 text-gold/70 mb-4" />
                <div className="text-sm text-[#f3ede2] font-light">
                  {category} · {language} · {style}
                </div>
                <div className="text-xs text-stone-400 mt-2">
                  Select options and generate a festive caption
                </div>
              </div>

              {caption && (
                <div className="absolute inset-0 flex flex-col justify-end pointer-events-none p-6 bg-gradient-to-t from-black/80 via-black/20 to-transparent">
                  <div className="text-center font-bold text-2xl sm:text-3xl text-[#fff8e6] uppercase drop-shadow-[0_4px_6px_rgba(0,0,0,0.9)] leading-tight">
                    {caption}
                  </div>
                </div>
              )}
            </div>

            {caption && !loading && (
              <div className="flex gap-4 justify-center mt-6">
                <Button
                  variant="outline"
                  className="rounded-full border-gold/40 bg-gold/10 text-gold-light hover:bg-gold/20"
                  onClick={handleGenerateCaption}
                >
                  <Download className="w-4 h-4 mr-2" /> Refresh Caption
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
