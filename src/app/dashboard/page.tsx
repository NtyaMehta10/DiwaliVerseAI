import Link from "next/link";
import { Sparkles, MessageSquare, BookOpen } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="space-y-12">
      <section className="space-y-3 pb-6 border-b border-gold/25">
        <div className="text-gold/85 text-[11px] tracking-[0.26em] uppercase font-medium">
          Aethon Labs · Creative Studios
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl gold-gradient-text">
          Your Creative Studio
        </h1>
        <p className="text-stone-300/85 font-light text-base max-w-2xl">
          Jump straight into any Swarna Deepotsav module—no account required.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/?module=greetings" className="group block">
          <div className="h-full royal-card p-7 rounded-2xl hover:border-gold/60 transition-all">
            <Sparkles className="w-7 h-7 text-gold mb-5" />
            <h2 className="font-serif text-2xl text-[#f3ede2] mb-2 group-hover:text-gold-light transition-colors">
              Royal Greeting Studio
            </h2>
            <p className="text-stone-300/80 font-light text-sm leading-relaxed mb-5">
              Compose Shagun greetings with wax-seal envelopes, Magic Share
              Links, and 4K PNG exports.
            </p>
            <div className="text-gold text-xs uppercase tracking-[0.14em] font-medium">
              Open Studio →
            </div>
          </div>
        </Link>

        <Link href="/dashboard/memes" className="group block">
          <div className="h-full royal-card p-7 rounded-2xl hover:border-gold/60 transition-all">
            <MessageSquare className="w-7 h-7 text-gold mb-5" />
            <h2 className="font-serif text-2xl text-[#f3ede2] mb-2 group-hover:text-gold-light transition-colors">
              Meme Studio
            </h2>
            <p className="text-stone-300/80 font-light text-sm leading-relaxed mb-5">
              Generate funny, relatable, context-aware Diwali memes to share the
              joy.
            </p>
            <div className="text-gold text-xs uppercase tracking-[0.14em] font-medium">
              Create Meme →
            </div>
          </div>
        </Link>

        <Link href="/learn" className="group block">
          <div className="h-full royal-card p-7 rounded-2xl hover:border-gold/60 transition-all">
            <BookOpen className="w-7 h-7 text-gold mb-5" />
            <h2 className="font-serif text-2xl text-[#f3ede2] mb-2 group-hover:text-gold-light transition-colors">
              Learn Hub
            </h2>
            <p className="text-stone-300/80 font-light text-sm leading-relaxed mb-5">
              Explore the five days of celebration, regional stories, and an
              interactive festival quiz.
            </p>
            <div className="text-gold text-xs uppercase tracking-[0.14em] font-medium">
              Explore →
            </div>
          </div>
        </Link>
      </section>
    </div>
  );
}
