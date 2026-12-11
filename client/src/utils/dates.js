const IST_TIMEZONE = 'Asia/Kolkata';

const istDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: IST_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

function formatDateIST(date) {
  const parts = istDateFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export function todayIST(date = new Date()) {
  const input = date instanceof Date ? date : new Date(date);
  return formatDateIST(input);
}

export function addDaysIST(dateStr, n) {
  const base = new Date(`${dateStr}T12:00:00+05:30`);
  if (Number.isNaN(base.getTime())) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  return formatDateIST(new Date(base.getTime() + Number(n) * 86400000));
}

export function formatDate(date, lang = 'en') {
  if (!date) return '';
  let parsed;
  if (date instanceof Date) {
    parsed = date;
  } else if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    parsed = new Date(`${date.trim()}T12:00:00+05:30`);
  } else {
    parsed = new Date(date);
  }
  if (Number.isNaN(parsed.getTime())) {
    return String(date);
  }
  const locale = lang === 'kn' ? 'kn-IN' : 'en-IN';
  return new Intl.DateTimeFormat(locale, {
    timeZone: IST_TIMEZONE,
    day: 'numeric',
    month: 'short',
  }).format(parsed);
}

export function getStaleDays(iso, now = new Date()) {
  if (!iso) return 0;
  const parsedMs = Date.parse(iso);
  if (Number.isNaN(parsedMs)) return 0;
  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const diffMs = Math.max(0, nowMs - parsedMs);
  const days = Math.floor(diffMs / 86400000);
  return days > 3 ? days : 0;
}

// TODO(native-review): review Kannada relative time phrasing
export function timeAgo(iso, lang = 'en', now = new Date()) {
  if (!iso) return '';
  const parsedMs = Date.parse(iso);
  if (Number.isNaN(parsedMs)) return '';

  const nowMs = now instanceof Date ? now.getTime() : new Date(now).getTime();
  const diffMs = Math.max(0, nowMs - parsedMs);
  const mins = Math.floor(diffMs / 60000);
  const hrs = Math.floor(diffMs / 3600000);
  const days = Math.floor(diffMs / 86400000);

  if (lang === 'kn') {
    if (mins < 1) return 'ಈಗಷ್ಟೇ ನವೀಕರಿಸಲಾಗಿದೆ';
    if (mins < 60) return `${mins} ನಿಮಿಷದ ಹಿಂದೆ ನವೀಕರಿಸಲಾಗಿದೆ`;
    if (hrs < 24) return `${hrs} ಗಂಟೆಯ ಹಿಂದೆ ನವೀಕರಿಸಲಾಗಿದೆ`;
    return `${days} ದಿನದ ಹಿಂದೆ ನವೀಕರಿಸಲಾಗಿದೆ`;
  }

  if (mins < 1) return 'Updated just now';
  if (mins < 60) return mins === 1 ? 'Updated 1 min ago' : `Updated ${mins} mins ago`;
  if (hrs < 24) return hrs === 1 ? 'Updated 1 hr ago' : `Updated ${hrs} hrs ago`;
  return days === 1 ? 'Updated 1 day ago' : `Updated ${days} days ago`;
}
