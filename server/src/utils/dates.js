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

function todayIST(date = new Date()) {
  const input = date instanceof Date ? date : new Date(date);
  return formatDateIST(input);
}

function addDaysIST(dateStr, n) {
  const base = new Date(`${dateStr}T12:00:00+05:30`);
  if (Number.isNaN(base.getTime())) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const shifted = new Date(base.getTime() + Number(n) * 86400000);
  return formatDateIST(shifted);
}

module.exports = {
  todayIST,
  addDaysIST,
};
