"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const TAG_COLORS = ["#FF3E8A22", "#FF8A0022", "#00C6D722", "#7C4DFF22", "#00D68F22"];

export default function TagEditor({
  tags,
  onChange,
  compact = false,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  compact?: boolean;
}) {
  const [value, setValue] = useState("");

  const add = () => {
    const t = value.trim();
    if (!t || tags.includes(t)) {
      setValue("");
      return;
    }
    onChange([...tags, t].slice(0, 10));
    setValue("");
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <AnimatePresence initial={false}>
        {tags.map((t, i) => (
          <motion.span
            key={t}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.6, opacity: 0 }}
            className="inline-flex items-center gap-1 rounded-full border border-ink/15 px-2 py-0.5 text-xs font-medium"
            style={{ background: TAG_COLORS[i % TAG_COLORS.length] }}
          >
            #{t}
            <button
              onClick={() => onChange(tags.filter((x) => x !== t))}
              className="text-ink/50 hover:text-candy-red"
              aria-label={`Remove tag ${t}`}
            >
              ×
            </button>
          </motion.span>
        ))}
      </AnimatePresence>
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add();
          }
        }}
        onBlur={add}
        placeholder={compact ? "+ tag" : "Add a tag and press Enter"}
        className={`!py-0.5 !px-2 text-xs ${compact ? "w-20" : "w-44"}`}
      />
    </div>
  );
}
