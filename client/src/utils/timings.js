/**
 * Convert a 24-hour "HH:MM" time string into 12-hour format like "6:00 AM" or "1:30 PM".
 */
export function formatTime12h(time24) {
  const match = String(time24 || '')
    .trim()
    .match(/^(\d{2}):(\d{2})$/);
  if (!match) return '';

  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 < 0 || hour24 > 23 || minute < 0 || minute > 59) return '';

  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
}

/**
 * Format from/to 24-hour strings as "6:00 AM - 1:30 PM".
 */
export function formatStallTimings(from24, to24) {
  const fromStr = formatTime12h(from24);
  const toStr = formatTime12h(to24);
  if (!fromStr || !toStr) return '';
  return `${fromStr} - ${toStr}`;
}

function parseSingleTimeTo24h(raw) {
  const match = String(raw || '')
    .trim()
    .match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return '';

  let hour = Number(match[1]);
  const minute = match[2] !== undefined ? Number(match[2]) : 0;
  const period = match[3] ? match[3].toUpperCase() : '';

  if (minute < 0 || minute > 59) return '';

  if (period) {
    if (hour < 1 || hour > 12) return '';
    if (period === 'AM') {
      hour = hour === 12 ? 0 : hour;
    } else {
      hour = hour === 12 ? 12 : hour + 12;
    }
  } else if (hour < 0 || hour > 23) {
    return '';
  }

  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * Parse stored stall timings text (e.g. "6:00 AM - 1:30 PM") into { from, to } "HH:MM" strings.
 */
export function parseStallTimings(text) {
  const parts = String(text || '')
    .trim()
    .split(/\s*[-–]\s*|\s+to\s+/i);
  if (parts.length !== 2) {
    return { from: '', to: '' };
  }
  const from = parseSingleTimeTo24h(parts[0]);
  const to = parseSingleTimeTo24h(parts[1]);
  if (!from || !to) {
    return { from: '', to: '' };
  }
  return { from, to };
}
