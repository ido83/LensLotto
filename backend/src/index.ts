import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { generateNumbers } from './generator';
import { fetchAndSeedDraws } from './scraper';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/api/draws', async (req, res) => {
  try {
    const page  = Math.max(1, parseInt(String(req.query.page  ?? '1')));
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit ?? '30'))));
    const skip  = (page - 1) * limit;
    const [draws, total] = await Promise.all([
      prisma.draw.findMany({ orderBy: { drawNumber: 'desc' }, skip, take: limit }),
      prisma.draw.count(),
    ]);
    res.json({ draws, total, page, pages: Math.ceil(total / limit) });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

app.get('/api/stats', async (_req, res) => {
  try {
    const draws = await prisma.draw.findMany({ orderBy: { drawNumber: 'desc' }, take: 200 });
    const freq: Record<number, number> = {};
    const strongFreq: Record<number, number> = {};
    for (let i = 1; i <= 37; i++) freq[i] = 0;
    for (let i = 1; i <= 7; i++) strongFreq[i] = 0;
    for (const d of draws) {
      d.numbers.forEach(n => { freq[n] = (freq[n] || 0) + 1; });
      strongFreq[d.strongNumber] = (strongFreq[d.strongNumber] || 0) + 1;
    }
    const lastSeen: Record<number, number> = {};
    for (let i = 1; i <= 37; i++) lastSeen[i] = 9999;
    draws.forEach((d, idx) => {
      d.numbers.forEach(n => { if (lastSeen[n] === 9999) lastSeen[n] = idx; });
    });
    res.json({ frequency: freq, strongFrequency: strongFreq, lastSeen, totalDraws: draws.length });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

app.post('/api/generate', async (req, res) => {
  try {
    const { strategy = 'random' } = req.body;
    const draws = await prisma.draw.findMany({ orderBy: { drawNumber: 'desc' }, take: 200 });
    const result = await generateNumbers(strategy, draws);
    const ticket = await prisma.generatedTicket.create({
      data: { numbers: result.numbers, strongNumber: result.strongNumber, strategy },
    });
    res.json(ticket);
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

app.get('/api/tickets', async (_req, res) => {
  try {
    const tickets = await prisma.generatedTicket.findMany({ orderBy: { createdAt: 'desc' }, take: 100 });
    res.json(tickets);
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

app.post('/api/seed', async (_req, res) => {
  try {
    const count = await fetchAndSeedDraws(prisma);
    res.json({ seeded: count });
  } catch (e) { res.status(500).json({ error: String(e) }); }
});

async function bootstrap() {
  try {
    const existing = await prisma.draw.count();
    if (existing > 0) {
      console.log(`Using ${existing} cached draws`);
      return;
    }

    console.log('Loading draw history from paisapi...');
    const count = await fetchAndSeedDraws(prisma);
    console.log(`Seeded/verified ${count} real draws`);
  } catch (e) {
    console.error('Seed error:', e);
    const existing = await prisma.draw.count();
    console.log(`Using ${existing} cached draws`);
  }
}

app.listen(PORT, async () => {
  console.log(`Backend on port ${PORT}`);
  await bootstrap();
});
