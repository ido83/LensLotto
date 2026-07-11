"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import Ball from "./Ball";
import type { Draw } from "@/lib/types";
import { readApiJson } from "@/lib/api";

interface DrawsResponse {
  draws?: Draw[];
  total?: number;
}

interface UpdateDrawsResponse {
  added: number;
  latestDraw?: Draw;
}

export default function DrawsTab() {
  const [draws, setDraws] = useState<Draw[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (q.trim()) params.set("q", q.trim());
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/draws?${params}`);
      const data = await readApiJson<DrawsResponse>(res);
      setDraws(data.draws ?? []);
      setTotal(data.total ?? 0);
      setNotice("");
    } catch (e) {
      setDraws([]);
      setTotal(0);
      setNotice(e instanceof Error ? e.message : "Could not load draws");
    } finally {
      setLoading(false);
    }
  }, [q, from, to, page]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const update = async () => {
    setUpdating(true);
    setNotice("");
    try {
      const res = await fetch("/api/draws/update", { method: "POST" });
      const data = await readApiJson<UpdateDrawsResponse>(res);
      setNotice(
        data.added > 0
          ? `Added ${data.added} new draw(s). Latest: #${data.latestDraw?.drawId} 🎉`
          : "Already up to date ✓"
      );
      setPage(0);
      load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Update failed");
    } finally {
      setUpdating(false);
    }
  };

  const pages = Math.ceil(total / 50);

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink/60 grow min-w-52">
          Search numbers (“7 23”) or a draw id (“#3720”)
          <input type="text" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="7 23  ·  #3720" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink/60">
          From
          <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(0); }} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink/60">
          To
          <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(0); }} />
        </label>
        <motion.button
          onClick={update}
          disabled={updating}
          whileTap={{ scale: 0.96 }}
          className="chunky-btn ml-auto px-5 py-2.5 text-white"
          style={{ background: "linear-gradient(135deg, #FF8A00, #FF3E8A)" }}
        >
          {updating ? "Fetching from pais.co.il…" : "Update from Pais ⟳"}
        </motion.button>
      </div>

      {notice && <div className="card p-3 text-sm bg-candy-yellow/15">{notice}</div>}

      {loading ? (
        <div className="text-center py-12 text-ink/50 animate-pulse font-display">Loading draws…</div>
      ) : draws.length === 0 ? (
        <div className="card p-10 text-center text-ink/60">
          <div className="text-4xl mb-2">🇮🇱</div>
          No draws stored yet. Press <b>Update from Pais</b> to download the full official Lotto history.
        </div>
      ) : (
        <>
          <div className="text-sm text-ink/60">{total.toLocaleString()} draw(s) found</div>
          <div className="flex flex-col gap-2">
            {draws.map((d, row) => (
              <motion.div
                key={d.drawId}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0, transition: { delay: Math.min(row, 12) * 0.03 } }}
                className="card px-4 py-3 flex items-center gap-3 flex-wrap"
              >
                <span className="font-display font-bold text-candy-violet w-16">#{d.drawId}</span>
                <span className="text-sm text-ink/60 w-24">
                  {new Date(d.date).toLocaleDateString("en-GB")}
                </span>
                <span className="flex gap-1.5 items-center flex-wrap">
                  {d.numbers.map((n) => (
                    <Ball key={`${d.drawId}-${n}`} n={n} size="sm" animate={false} />
                  ))}
                  <span className="text-ink/30 font-bold mx-0.5">+</span>
                  <Ball n={d.strong} strong size="sm" animate={false} />
                </span>
              </motion.div>
            ))}
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 py-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="chunky-btn px-4 py-1.5 text-sm bg-white"
              >
                ← Newer
              </button>
              <span className="text-sm text-ink/60">
                Page {page + 1} / {pages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                disabled={page >= pages - 1}
                className="chunky-btn px-4 py-1.5 text-sm bg-white"
              >
                Older →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
