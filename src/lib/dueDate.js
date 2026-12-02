// Helpers for due dates. The server sends the day as text, like "2026-12-10".

function parseDay(text) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text || '');
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

export function formatDay(text) {
  const d = parseDay(text);
  return d ? d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '';
}

// Today as "YYYY-MM-DD" in the browser's own time zone.
export function todayKey() {
  const n = new Date();
  const pad = (v) => String(v).padStart(2, '0');
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

// Turns a due date into words and a tone: 'today' | 'soon' | 'later' | 'past'.
export function describeDue(text, category) {
  const due = parseDay(text);
  if (!due) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((due - today) / 86400000);
  const isEvent = category === 'Events';
  const date = formatDay(text);

  if (days < 0) return { tone: 'past', date, label: isEvent ? `Event was on ${date}` : `Was due ${date}` };
  if (days === 0) return { tone: 'today', date, label: isEvent ? 'Event today' : 'Due today' };
  if (days === 1) return { tone: 'today', date, label: isEvent ? 'Event tomorrow' : 'Due tomorrow' };
  if (days <= 3) return { tone: 'soon', date, label: isEvent ? `Event in ${days} days` : `Due in ${days} days` };
  if (days <= 7) return { tone: 'later', date, label: isEvent ? `Event in ${days} days` : `Due in ${days} days` };
  return { tone: 'later', date, label: isEvent ? `Event on ${date}` : `Due ${date}` };
}