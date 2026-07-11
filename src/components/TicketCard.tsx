"use client";

import { motion } from "framer-motion";
import Ball from "./Ball";
import TagEditor from "./TagEditor";
import type { Ticket } from "@/lib/types";

const STRATEGY_EMOJI: Record<string, string> = {
  random: "🎲",
  hot: "🔥",
  cold: "🧊",
  balanced: "⚖️",
  smart: "📊",
  manual: "✍️",
  imported: "📥",
};

export default function TicketCard({
  ticket,
  selected,
  onToggleSelect,
  onTagsChange,
  onDelete,
  animateBalls = false,
}: {
  ticket: Ticket;
  selected?: boolean;
  onToggleSelect?: () => void;
  onTagsChange: (tags: string[]) => void;
  onDelete: () => void;
  animateBalls?: boolean;
}) {
  const date = new Date(ticket.createdAt);
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      className={`card p-4 flex flex-col gap-3 ${selected ? "ring-4 ring-candy-violet/40" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-ink/60">
          {onToggleSelect && (
            <input
              type="checkbox"
              checked={!!selected}
              onChange={onToggleSelect}
              className="w-4 h-4 accent-[#7C4DFF]"
              aria-label="Select ticket"
            />
          )}
          <span className="font-display font-semibold text-ink">
            {STRATEGY_EMOJI[ticket.strategy] ?? "🎟️"} {ticket.strategy}
          </span>
          <span>·</span>
          <span>
            {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        <button
          onClick={onDelete}
          className="text-ink/40 hover:text-candy-red text-lg leading-none"
          title="Delete ticket"
          aria-label="Delete ticket"
        >
          🗑
        </button>
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        {ticket.numbers.map((n, i) => (
          <Ball key={`${ticket.id}-${n}`} n={n} index={i} animate={animateBalls} />
        ))}
        <span className="mx-1 text-ink/30 font-display font-bold">+</span>
        <Ball n={ticket.strong} strong index={6} animate={animateBalls} />
      </div>

      <TagEditor tags={ticket.tags} onChange={onTagsChange} compact />
    </motion.div>
  );
}
