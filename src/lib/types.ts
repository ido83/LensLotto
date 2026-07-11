export interface Ticket {
  id: string;
  numbers: number[];
  strong: number;
  strategy: string;
  tags: string[];
  createdAt: string;
}

export interface Draw {
  drawId: number;
  date: string;
  numbers: number[];
  strong: number;
}

export interface StatsSummary {
  totalDraws: number;
  hot: { n: number; count: number }[];
  cold: { n: number; count: number }[];
  strongHot: { n: number; count: number }[];
}
