import fs from 'node:fs';

const FILE = 'agenda-events.json';
const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const now = new Date();
const todayISO = now.toISOString().slice(0, 10);

const activeEvents = (raw.events || [])
  .filter((ev) => !ev.endDate || ev.endDate >= todayISO)
  .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))
  .map((ev) => {
    const start = new Date(`${ev.startDate}T00:00:00Z`);
    const daysLeft = Math.max(0, Math.ceil((start.getTime() - now.getTime()) / 86400000));
    return { ...ev, daysLeft };
  });

const output = {
  updatedAt: now.toISOString(),
  total: activeEvents.length,
  events: activeEvents,
};

fs.writeFileSync(FILE, JSON.stringify(output, null, 2) + '\n', 'utf8');
console.log(`Agenda actualitzada: ${activeEvents.length} esdeveniments actius (${todayISO})`);
