"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Ball from "./Ball";
import TagEditor from "./TagEditor";
import { STRATEGIES, StrategyId } from "@/lib/strategies";
import type { StatsSummary, Ticket } from "@/lib/types";
import { readApiJson } from "@/lib/api";

interface GenerateResponse {
  tickets: Ticket[];
  usedHistory: boolean;
}

export default function GenerateTab() {
  const [strategy, setStrategy] = useState<StrategyId>("random");
  const [count, setCount] = useState(1);
  const [tags, setTags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Ticket[]>([]);
  const [usedHistory, setUsedHistory] = useState(true);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/stats")
      .then((r) => readApiJson<StatsSummary>(r))
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  const generate = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ strategy, count, tags }),
      });
      const data = await readApiJson<GenerateResponse>(res);
      setResults(data.tickets);
      setUsedHistory(data.usedHistory || strategy === "random");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* strategy picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {STRATEGIES.map((s) => {
          const active = s.id === strategy;
          return (
            <motion.button
              key={s.id}
              onClick={() => setStrategy(s.id)}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.97 }}
              className={`card text-left p-4 border-2 transition-colors ${
                active ? "!border-candy-violet ring-4 ring-candy-violet/20" : "hover:!border-ink/25"
              }`}
            >
              <div className="text-2xl">{s.emoji}</div>
              <div className="font-display font-bold mt-1">{s.name}</div>
              <div className="text-xs text-ink/60 mt-1 leading-snug">{s.description}</div>
            </motion.button>
          );
        })}
      </div>

      {/* controls */}
      <div className="card p-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm font-medium">
          Tickets
          <input
            type="number"
            min={1}
            max={10}
            value={count}
            onChange={(e) => setCount(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
            className="w-16"
          />
        </label>
        <div className="flex items-center gap-2 text-sm font-medium">
          Tags for this batch
          <TagEditor tags={tags} onChange={setTags} />
        </div>
        <motion.button
          onClick={generate}
          disabled={busy}
          whileTap={{ scale: 0.96 }}
          className="chunky-btn ml-auto px-8 py-3 text-lg text-white"
          style={{ background: "linear-gradient(135deg, #FF3E8A, #7C4DFF)" }}
        >
          {busy ? "Rolling…" : "Generate 🎉"}
        </motion.button>
      </div>

      {error && (
        <div className="card p-3 border-candy-red/40 bg-candy-red/5 text-candy-red text-sm">{error}</div>
      )}
      {!usedHistory && (
        <div className="card p-3 text-sm bg-candy-yellow/15">
          ⚠️ No draw history in the database yet, so this strategy fell back to pure random. Open the{" "}
          <b>Draw history</b> tab and press <b>Update from Pais</b> first.
        </div>
      )}

      {/* results */}
      <AnimatePresence mode="popLayout">
        {results.map((t, ti) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0, transition: { delay: ti * 0.1 } }}
            className="card p-5 flex items-center gap-2 flex-wrap"
          >
            {t.numbers.map((n, i) => (
              <Ball key={`${t.id}-${n}`} n={n} size="lg" index={ti * 7 + i} />
            ))}
            <span className="mx-2 text-ink/30 font-display font-bold text-2xl">+</span>
            <Ball n={t.strong} strong size="lg" index={ti * 7 + 6} />
            <span className="ml-auto text-sm text-ink/50">saved to My tickets ✓</span>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* stats strip */}
      {stats && stats.totalDraws > 0 && (
        <div className="card p-4">
          <div className="font-display font-bold mb-3">
            📈 From {stats.totalDraws.toLocaleString()} real draws
          </div>
          <div className="grid sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-ink/60 mb-1.5">🔥 Hottest numbers</div>
              <div className="flex gap-1.5 flex-wrap">
                {stats.hot.map((h, i) => (
                  <Ball key={h.n} n={h.n} size="sm" index={i} animate={false} />
                ))}
              </div>
            </div>
            <div>
              <div className="text-ink/60 mb-1.5">🧊 Coldest numbers</div>
              <div className="flex gap-1.5 flex-wrap">
                {stats.cold.map((c, i) => (
                  <Ball key={c.n} n={c.n} size="sm" index={i} animate={false} />
                ))}
              </div>
            </div>
            <div>
              <div className="text-ink/60 mb-1.5">⭐ Hottest strong numbers</div>
              <div className="flex gap-1.5 flex-wrap">
                {stats.strongHot.map((s, i) => (
                  <Ball key={s.n} n={s.n} strong size="sm" index={i} animate={false} />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
