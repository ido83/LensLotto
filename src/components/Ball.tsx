"use client";

import { motion } from "framer-motion";

const COLORS = ["#FF3E8A", "#FF8A00", "#FFC81A", "#00C6D7", "#7C4DFF", "#00D68F"];

export function ballColor(n: number) {
  return COLORS[n % COLORS.length];
}

interface BallProps {
  n: number;
  strong?: boolean;
  size?: "sm" | "md" | "lg";
  index?: number; // for staggered entrance
  animate?: boolean;
}

const SIZES = {
  sm: "w-7 h-7 text-xs",
  md: "w-10 h-10 text-base",
  lg: "w-14 h-14 text-xl",
};

export default function Ball({ n, strong = false, size = "md", index = 0, animate = true }: BallProps) {
  const bg = strong ? "#FF3131" : ballColor(n);
  return (
    <motion.span
      initial={animate ? { scale: 0, y: -24, rotate: -30 } : false}
      animate={{ scale: 1, y: 0, rotate: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 16, delay: index * 0.07 }}
      whileHover={{ scale: 1.15, rotate: 8 }}
      className={`relative inline-flex items-center justify-center rounded-full font-display font-bold text-white select-none ${SIZES[size]}`}
      style={{
        background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.35) 12%, ${bg} 42%)`,
        boxShadow: `inset -3px -5px 8px rgba(43,33,64,0.35), 0 3px 6px rgba(43,33,64,0.25)`,
        textShadow: "0 1px 2px rgba(43,33,64,0.5)",
      }}
      title={strong ? `Strong number ${n}` : `${n}`}
    >
      {n}
      {strong && (
        <span className="absolute -top-1.5 -right-1.5 text-[10px] leading-none" aria-hidden>
          ⭐
        </span>
      )}
    </motion.span>
  );
}
