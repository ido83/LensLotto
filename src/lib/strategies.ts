// Israeli Lotto rules (Mifal HaPais "Lotto"):
//   pick 6 numbers from 1-37 + 1 strong number from 1-7
export const MAX_NUMBER = 37;
export const PICKS = 6;
export const MAX_STRONG = 7;

export type StrategyId = "random" | "hot" | "cold" | "balanced" | "smart";

export interface StrategyInfo {
  id: StrategyId;
  name: string;
  emoji: string;
  description: string;
  needsHistory: boolean;
}

export const STRATEGIES: StrategyInfo[] = [
  {
    id: "random",
    name: "Pure luck",
    emoji: "🎲",
    description: "Every number has an equal chance. The classic quick pick.",
    needsHistory: false,
  },
  {
    id: "hot",
    name: "Hot numbers",
    emoji: "🔥",
    description: "Favors numbers that appear most often in past draws.",
    needsHistory: true,
  },
  {
    id: "cold",
    name: "Cold & overdue",
    emoji: "🧊",
    description: "Favors numbers drawn rarely or not seen for a long time.",
    needsHistory: true,
  },
  {
    id: "balanced",
    name: "Hot + cold mix",
    emoji: "⚖️",
    description: "Half of the ticket from hot numbers, half from cold ones.",
    needsHistory: true,
  },
  {
    id: "smart",
    name: "Statistical profile",
    emoji: "📊",
    description:
      "Frequency-weighted picks filtered to match typical historic sum and odd/even balance.",
    needsHistory: true,
  },
];

export interface DrawLike {
  drawId: number;
  numbers: number[];
  strong: number;
}

export interface HistoryStats {
  freq: number[]; // index 1..37 -> count
  strongFreq: number[]; // index 1..7 -> count
  lastSeen: number[]; // index 1..37 -> draws since last appearance
  sumP10: number;
  sumP90: number;
  totalDraws: number;
}

export function computeStats(draws: DrawLike[]): HistoryStats {
  const freq = new Array(MAX_NUMBER + 1).fill(0);
  const strongFreq = new Array(MAX_STRONG + 1).fill(0);
  const lastSeen = new Array(MAX_NUMBER + 1).fill(Number.MAX_SAFE_INTEGER);
  const sums: number[] = [];

  // draws sorted newest first
  const sorted = [...draws].sort((a, b) => b.drawId - a.drawId);
  sorted.forEach((d, age) => {
    let sum = 0;
    for (const n of d.numbers) {
      if (n >= 1 && n <= MAX_NUMBER) {
        freq[n]++;
        if (lastSeen[n] === Number.MAX_SAFE_INTEGER) lastSeen[n] = age;
        sum += n;
      }
    }
    if (d.strong >= 1 && d.strong <= MAX_STRONG) strongFreq[d.strong]++;
    sums.push(sum);
  });

  sums.sort((a, b) => a - b);
  const pct = (p: number) =>
    sums.length ? sums[Math.min(sums.length - 1, Math.floor(p * sums.length))] : 0;

  return {
    freq,
    strongFreq,
    lastSeen,
    sumP10: pct(0.1),
    sumP90: pct(0.9),
    totalDraws: draws.length,
  };
}

function weightedSample(weights: number[], count: number): number[] {
  // weights index = number; index 0 unused
  const picked = new Set<number>();
  const w = [...weights];
  while (picked.size < count) {
    let total = 0;
    for (let i = 1; i < w.length; i++) if (!picked.has(i)) total += w[i];
    if (total <= 0) {
      // fall back to uniform among remaining
      const remaining = [];
      for (let i = 1; i < w.length; i++) if (!picked.has(i)) remaining.push(i);
      picked.add(remaining[Math.floor(Math.random() * remaining.length)]);
      continue;
    }
    let r = Math.random() * total;
    for (let i = 1; i < w.length; i++) {
      if (picked.has(i)) continue;
      r -= w[i];
      if (r <= 0) {
        picked.add(i);
        break;
      }
    }
  }
  return [...picked].sort((a, b) => a - b);
}

function uniformPick(max: number, count: number): number[] {
  const pool = Array.from({ length: max }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

function pickStrong(stats: HistoryStats | null, mode: "hot" | "cold" | "uniform"): number {
  if (!stats || stats.totalDraws === 0 || mode === "uniform")
    return 1 + Math.floor(Math.random() * MAX_STRONG);
  const max = Math.max(...stats.strongFreq);
  const weights = new Array(MAX_STRONG + 1).fill(0);
  for (let i = 1; i <= MAX_STRONG; i++) {
    weights[i] = mode === "hot" ? stats.strongFreq[i] + 1 : max - stats.strongFreq[i] + 1;
  }
  return weightedSample(weights, 1)[0];
}

export interface GeneratedTicket {
  numbers: number[];
  strong: number;
}

export function generateTicket(strategy: StrategyId, stats: HistoryStats | null): GeneratedTicket {
  const noHistory = !stats || stats.totalDraws === 0;
  if (strategy === "random" || noHistory) {
    return { numbers: uniformPick(MAX_NUMBER, PICKS), strong: pickStrong(null, "uniform") };
  }

  const s = stats!;
  const maxFreq = Math.max(...s.freq);

  const hotWeights = new Array(MAX_NUMBER + 1).fill(0);
  const coldWeights = new Array(MAX_NUMBER + 1).fill(0);
  for (let i = 1; i <= MAX_NUMBER; i++) {
    hotWeights[i] = s.freq[i] + 1;
    const overdue = Math.min(s.lastSeen[i], s.totalDraws); // draws since last seen
    coldWeights[i] = (maxFreq - s.freq[i] + 1) * (1 + overdue / Math.max(1, s.totalDraws));
  }

  switch (strategy) {
    case "hot":
      return { numbers: weightedSample(hotWeights, PICKS), strong: pickStrong(s, "hot") };
    case "cold":
      return { numbers: weightedSample(coldWeights, PICKS), strong: pickStrong(s, "cold") };
    case "balanced": {
      const hotPart = weightedSample(hotWeights, 3);
      const remainingCold = [...coldWeights];
      hotPart.forEach((n) => (remainingCold[n] = 0));
      const coldPart = weightedSample(remainingCold, 3);
      return {
        numbers: [...hotPart, ...coldPart].sort((a, b) => a - b),
        strong: pickStrong(s, "hot"),
      };
    }
    case "smart": {
      // frequency-weighted, but keep tickets inside the historical
      // sum range and with a sane odd/even balance
      for (let attempt = 0; attempt < 200; attempt++) {
        const numbers = weightedSample(hotWeights, PICKS);
        const sum = numbers.reduce((a, b) => a + b, 0);
        const odd = numbers.filter((n) => n % 2 === 1).length;
        const sumOk = s.sumP10 === 0 || (sum >= s.sumP10 && sum <= s.sumP90);
        if (sumOk && odd >= 2 && odd <= 4) {
          return { numbers, strong: pickStrong(s, "hot") };
        }
      }
      return { numbers: weightedSample(hotWeights, PICKS), strong: pickStrong(s, "hot") };
    }
  }
}
