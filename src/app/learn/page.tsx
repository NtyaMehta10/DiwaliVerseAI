"use client";

import { useState } from "react";
import { BookOpen, CheckCircle2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SwarnaTopBar } from "@/components/swarna/SwarnaTopBar";
import { FloatingDock } from "@/components/swarna/FloatingDock";

const TIMELINE = [
  {
    day: "Day 1",
    title: "Dhanteras",
    description:
      "The festival begins with Dhanteras, dedicated to wealth and prosperity. Homes are cleaned, and it is considered auspicious to buy gold, silver, or new utensils.",
    region: "Across India",
  },
  {
    day: "Day 2",
    title: "Naraka Chaturdashi / Choti Diwali",
    description:
      "Celebrated to mark the defeat of the demon Narakasura by Lord Krishna. Early morning oil baths and the lighting of the first few diyas are traditional.",
    region: "Especially significant in South India and Maharashtra",
  },
  {
    day: "Day 3",
    title: "Lakshmi Puja / Diwali",
    description:
      "The main day of the festival. Families gather for Lakshmi Puja to invite the Goddess of Wealth into their homes, followed by feasts and fireworks.",
    region: "Across India",
  },
  {
    day: "Day 4",
    title: "Govardhan Puja / Padwa",
    description:
      "Commemorates Lord Krishna lifting Mount Govardhan. In some regions, it is celebrated as the start of the new financial year or as a celebration of marital devotion.",
    region: "North and West India",
  },
  {
    day: "Day 5",
    title: "Bhai Dooj",
    description:
      "The final day honors the bond between brothers and sisters. Sisters pray for their brothers' long and happy lives and apply a protective tilak on their foreheads.",
    region: "Across India",
  },
];

const QUIZ_QUESTIONS = [
  {
    question:
      "What does the word 'Diwali' literally translate to in Sanskrit?",
    options: [
      "Festival of Lights",
      "Row of Lights",
      "Victory of Good",
      "New Beginning",
    ],
    answer: 1,
  },
  {
    question:
      "Which Goddess is primarily worshipped on the main day of Diwali?",
    options: ["Saraswati", "Parvati", "Lakshmi", "Durga"],
    answer: 2,
  },
  {
    question: "What is the traditional oil lamp used during Diwali called?",
    options: ["Lantern", "Candle", "Diya", "Torch"],
    answer: 2,
  },
];

export default function LearnHubPage() {
  const [activeQuizIndex, setActiveQuizIndex] = useState(-1);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const handleStartQuiz = () => {
    setActiveQuizIndex(0);
    setScore(0);
    setShowResult(false);
    setSelectedOption(null);
  };

  const handleOptionSelect = (index: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(index);

    if (index === QUIZ_QUESTIONS[activeQuizIndex].answer) {
      setScore((s) => s + 1);
    }

    window.setTimeout(() => {
      if (activeQuizIndex < QUIZ_QUESTIONS.length - 1) {
        setActiveQuizIndex((i) => i + 1);
        setSelectedOption(null);
      } else {
        setShowResult(true);
      }
    }, 1500);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <SwarnaTopBar activeRoute="learn" />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-8 pt-10 pb-36">
        {/* Header */}
        <section className="text-center max-w-3xl mx-auto mb-20">
          <div className="text-gold/85 text-[11px] tracking-[0.26em] uppercase font-medium flex items-center justify-center gap-2 mb-5">
            <BookOpen className="w-4 h-4" /> Explore the traditions
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl text-[#f3ede2] leading-tight mb-6">
            The Story Behind
            <br />
            <span className="gold-gradient-text">the Lights</span>
          </h1>
          <p className="text-stone-300/85 font-light text-base sm:text-lg leading-relaxed">
            Diwali is a five-day festival celebrating the triumph of light over
            darkness. While stories vary across regions—from Lord Rama&apos;s
            return to Ayodhya to Lord Krishna&apos;s victory over Narakasura—the
            spirit of joy and renewal remains universal.
          </p>
        </section>

        {/* Five-Day Festival Timeline */}
        <section aria-label="Five days of Diwali" className="mb-24 relative">
          <div className="absolute left-[15px] md:left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-gold/35 to-transparent" />

          <div className="space-y-14">
            {TIMELINE.map((item, idx) => (
              <div
                key={item.day}
                className={`relative flex flex-col md:flex-row gap-8 md:gap-16 ${
                  idx % 2 === 0 ? "md:flex-row-reverse" : ""
                }`}
              >
                <div className="absolute left-[11px] md:left-1/2 md:-ml-[5px] top-6 w-2.5 h-2.5 rounded-full bg-gold border-2 border-royal-bg ring-4 ring-gold/20 z-10" />

                <div
                  className={`md:w-1/2 pl-12 md:pl-0 ${
                    idx % 2 === 0
                      ? "md:pr-14 text-left"
                      : "md:pl-14 md:text-right"
                  }`}
                >
                  <div className="royal-card rounded-2xl p-6">
                    <div className="text-gold text-[11px] tracking-[0.22em] uppercase font-medium mb-2">
                      {item.day}
                    </div>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#f3ede2] mb-3">
                      {item.title}
                    </h2>
                    <p className="text-stone-300/85 font-light text-sm leading-relaxed mb-4">
                      {item.description}
                    </p>
                    <div className="inline-block px-3 py-1 border border-gold/30 rounded-full text-xs text-gold-light/90 bg-gold/[0.06]">
                      {item.region}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Quiz */}
        <section aria-label="Festival Knowledge Quiz" className="max-w-3xl mx-auto">
          <div className="royal-card rounded-2xl p-8 md:p-12 text-center">
            {activeQuizIndex === -1 && !showResult && (
              <div className="space-y-6">
                <p className="text-[10px] tracking-[0.26em] uppercase text-gold/85">
                  INTERACTIVE CHALLENGE
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#f3ede2]">
                  Test your Knowledge
                </h2>
                <p className="text-stone-300/85 font-light mb-8">
                  Ready to see how much you know about the festival of lights?
                </p>
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  className="gold-pill-btn px-10 py-3 rounded-full text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  Start Quiz
                </button>
              </div>
            )}

            {activeQuizIndex >= 0 && !showResult && (
              <div className="space-y-8">
                <div className="flex justify-between text-xs text-gold-light/80 uppercase tracking-widest border-b border-gold/20 pb-4">
                  <span>
                    Question {activeQuizIndex + 1} of {QUIZ_QUESTIONS.length}
                  </span>
                  <span>Score: {score}</span>
                </div>

                <h3 className="font-serif text-2xl md:text-3xl text-[#f3ede2] leading-tight">
                  {QUIZ_QUESTIONS[activeQuizIndex].question}
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  {QUIZ_QUESTIONS[activeQuizIndex].options.map((opt, i) => {
                    let btnClass =
                      "border-gold/25 bg-royal-bg/70 hover:border-gold/70 text-stone-200 hover:text-gold-light h-auto py-4 font-light";

                    if (selectedOption !== null) {
                      if (i === QUIZ_QUESTIONS[activeQuizIndex].answer) {
                        btnClass =
                          "border-emerald-400 bg-emerald-500/15 text-emerald-300 h-auto py-4 font-medium";
                      } else if (i === selectedOption) {
                        btnClass =
                          "border-rose-400 bg-rose-500/15 text-rose-300 h-auto py-4 font-medium";
                      } else {
                        btnClass =
                          "border-white/10 opacity-45 h-auto py-4 font-light cursor-not-allowed";
                      }
                    }

                    return (
                      <Button
                        key={i}
                        variant="outline"
                        className={btnClass}
                        onClick={() => handleOptionSelect(i)}
                        disabled={selectedOption !== null}
                      >
                        {opt}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            {showResult && (
              <div className="space-y-6">
                <div className="w-20 h-20 mx-auto bg-gold/15 border border-gold/40 rounded-full flex items-center justify-center mb-4">
                  <CheckCircle2 className="w-10 h-10 text-gold" />
                </div>
                <h2 className="font-serif text-4xl text-[#f3ede2]">
                  Quiz Completed!
                </h2>
                <p className="text-xl text-stone-300 font-light mb-8">
                  You scored{" "}
                  <span className="text-gold-light font-medium">{score}</span>{" "}
                  out of {QUIZ_QUESTIONS.length}.
                </p>
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  className="inline-flex items-center px-6 py-2.5 rounded-full border border-gold/45 bg-gold/10 hover:bg-gold/20 text-xs uppercase tracking-[0.12em] text-gold-light"
                >
                  Try Again <RefreshCw className="ml-2 w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <FloatingDock activeRoute="learn" />
    </div>
  );
}
