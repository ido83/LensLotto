"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import TicketCard from "./TicketCard";
import type { Ticket } from "@/lib/types";
import { readApiJson } from "@/lib/api";

interface TicketsResponse {
  tickets?: Ticket[];
}

interface ImportResponse {
  imported: number;
  skipped: number;
}

export default function HistoryTab() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/tickets?${params}`);
      const data = await readApiJson<TicketsResponse>(res);
      setTickets(data.tickets ?? []);
      setNotice("");
    } catch (e) {
      setTickets([]);
      setNotice(e instanceof Error ? e.message : "Could not load tickets");
    } finally {
      setLoading(false);
    }
  }, [q, from, to]);

  useEffect(() => {
    const t = setTimeout(load, 300); // debounce while typing
    return () => clearTimeout(t);
  }, [load]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const updateTags = async (id: string, tags: string[]) => {
    setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, tags } : t)));
    await fetch(`/api/tickets/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags }),
    });
  };

  const remove = async (id: string) => {
    setTickets((prev) => prev.filter((t) => t.id !== id));
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    await fetch(`/api/tickets/${id}`, { method: "DELETE" });
  };

  const exportTickets = (all: boolean) => {
    const url = all
      ? "/api/tickets/export"
      : `/api/tickets/export?ids=${[...selected].join(",")}`;
    window.open(url, "_blank");
  };

  const importFile = async (file: File) => {
    setNotice("");
    try {
      const json = JSON.parse(await file.text());
      const res = await fetch("/api/tickets/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(json),
      });
      const data = await readApiJson<ImportResponse>(res);
      setNotice(`Imported ${data.imported} ticket(s)${data.skipped ? `, skipped ${data.skipped} invalid` : ""} ✓`);
      load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Import failed — is this a valid JSON export?");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* toolbar */}
      <div className="card p-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink/60 grow min-w-52">
          Search numbers (e.g. “7 23”) or a tag
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="7 23 31  ·  birthday" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink/60">
          From
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink/60">
          To
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="flex gap-2 ml-auto">
          <button
            onClick={() => exportTickets(false)}
            disabled={selected.size === 0}
            className="chunky-btn px-4 py-2 text-sm bg-candy-cyan text-white"
          >
            Export selected ({selected.size})
          </button>
          <button onClick={() => exportTickets(true)} className="chunky-btn px-4 py-2 text-sm bg-candy-violet text-white">
            Export all
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="chunky-btn px-4 py-2 text-sm bg-candy-green text-white"
          >
            Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importFile(f);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {notice && <div className="card p-3 text-sm bg-candy-green/10">{notice}</div>}

      {loading ? (
        <div className="text-center py-12 text-ink/50 animate-pulse font-display">Loading tickets…</div>
      ) : tickets.length === 0 ? (
        <div className="card p-10 text-center text-ink/60">
          <div className="text-4xl mb-2">🎟️</div>
          No tickets here yet. Generate some numbers or import a JSON file.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {tickets.map((t) => (
              <TicketCard
                key={t.id}
                ticket={t}
                selected={selected.has(t.id)}
                onToggleSelect={() => toggle(t.id)}
                onTagsChange={(tags) => updateTags(t.id, tags)}
                onDelete={() => remove(t.id)}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
