"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import GenerateTab from "@/components/GenerateTab";
import HistoryTab from "@/components/HistoryTab";
import DrawsTab from "@/components/DrawsTab";
import Ball from "@/components/Ball";

const TABS = [
  { id: "generate", label: "Generate", emoji: "🎰" },
  { id: "history", label: "My tickets", emoji: "🎟️" },
  { id: "draws", label: "Draw history", emoji: "🇮🇱" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function Home() {
  const [tab, setTab] = useState<TabId>("generate");

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      {/* header */}
      <header className="flex flex-wrap items-center gap-4 mb-8">
        <div className="flex gap-1.5">
          {[7, 14, 23].map((n, i) => (
            <Ball key={n} n={n} index={i} />
          ))}
        </div>
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-none">
            Lotto <span className="text-candy-pink">Lab</span>{" "}
            <span className="text-candy-violet">· לוטו</span>
          </h1>
          <p className="text-ink/60 text-sm mt-1">
            Israeli Lotto number generator
          </p>
        </div>
      </header>

      {/* tab bar */}
      <nav className="relative flex gap-1 bg-white border-2 border-ink/10 rounded-2xl p-1.5 mb-6 shadow-card w-fit">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`relative px-4 sm:px-6 py-2.5 rounded-xl font-display font-bold text-sm sm:text-base transition-colors ${
              tab === t.id ? "text-white" : "text-ink/60 hover:text-ink"
            }`}
          >
            {tab === t.id && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded-xl -z-10"
                style={{ background: "linear-gradient(135deg, #7C4DFF, #FF3E8A)" }}
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            {t.emoji} {t.label}
          </button>
        ))}
      </nav>

      {/* tab content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.18 }}
        >
          {tab === "generate" && <GenerateTab />}
          {tab === "history" && <HistoryTab />}
          {tab === "draws" && <DrawsTab />}
        </motion.div>
      </AnimatePresence>

      <footer className="mt-12 text-center text-xs text-ink/40">
        For fun only — every combination has exactly the same odds. Play responsibly. 🍀
        <br />
        <strong className="text-ink/60">
          For personal use only. The creator takes no responsibility for its use and is not
          affiliated with, endorsed by, or connected to the real Mifal HaPais in any way.
        </strong>
      </footer>
    </main>
  );
}
