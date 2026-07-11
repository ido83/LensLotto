// Fetch + parse official Israeli Lotto results from Mifal HaPais.
// The Pais site exposes the full lotto history as a CSV download.
const PAIS_CSV_URLS = [
  "https://www.pais.co.il/lotto/lotto_resultsDownload.aspx",
  "https://pais.co.il/lotto/lotto_resultsDownload.aspx",
  "http://www.pais.co.il/lotto/lotto_resultsDownload.aspx",
] as const;

const PAIS_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
  Accept: "text/csv,text/plain,application/text,*/*",
  "Accept-Language": "he-IL,he;q=0.9,en;q=0.8",
  Referer: "https://www.pais.co.il/lotto/",
};

export interface ParsedDraw {
  drawId: number;
  date: Date;
  numbers: number[];
  strong: number;
}

// Rows look like: 3720,25/06/2024,5,11,17,25,30,36,4[,...]
// (header row is in Hebrew; we simply skip anything that doesn't parse)
export function parsePaisCsv(csv: string): ParsedDraw[] {
  const out: ParsedDraw[] = [];
  for (const rawLine of csv.split(/\r?\n/)) {
    const cells = rawLine.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    if (cells.length < 9) continue;

    const drawId = Number(cells[0]);
    if (!Number.isInteger(drawId) || drawId <= 0) continue;

    const dateMatch = cells[1].match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (!dateMatch) continue;
    let year = Number(dateMatch[3]);
    if (year < 100) year += 2000;
    const date = new Date(Date.UTC(year, Number(dateMatch[2]) - 1, Number(dateMatch[1])));
    if (isNaN(date.getTime())) continue;

    const numbers = cells.slice(2, 8).map(Number);
    if (numbers.some((n) => !Number.isInteger(n) || n < 1 || n > 37)) continue;

    const strong = Number(cells[8]);
    if (!Number.isInteger(strong) || strong < 1 || strong > 7) continue;

    out.push({ drawId, date, numbers: [...numbers].sort((a, b) => a - b), strong });
  }
  return out;
}

export async function fetchPaisDraws(snapshotUrl?: string): Promise<ParsedDraw[]> {
  const failures: string[] = [];
  const urls = snapshotUrl ? [...PAIS_CSV_URLS, snapshotUrl] : PAIS_CSV_URLS;

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: PAIS_HEADERS,
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) {
        failures.push(`${new URL(url).hostname}: HTTP ${res.status}`);
        continue;
      }

      // The file is numeric except for the Hebrew header, so a lossy decode is fine.
      const buffer = await res.arrayBuffer();
      const text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
      const draws = parsePaisCsv(text);
      if (draws.length > 0) return draws;
      failures.push(`${new URL(url).hostname}: CSV contained no valid draws`);
    } catch (error) {
      const cause = error instanceof Error && error.cause;
      const causeMessage = cause instanceof Error ? ` (${cause.message})` : "";
      failures.push(
        `${new URL(url).hostname}: ${error instanceof Error ? error.message : "request failed"}${causeMessage}`
      );
    }
  }

  throw new Error(`all live and snapshot download attempts failed: ${failures.join("; ")}`);
}
