export const CATEGORIES = [
  'All',
  'Vegetables',
  'Fruits',
  'Grains & Pulses',
  'Coffee & Plantation',
  'Leafy Greens',
  'Spices & Herbs',
];

export const CROP_CATEGORIES = CATEGORIES.filter((c) => c !== 'All');

export const STATUS_OPTIONS = ['Available', 'Limited Stock', 'Sold Out'];

// Tinted pills with dark readable text (>= 4.5:1 on the tinted surface).
export function getStatusBadgeClasses(status) {
  switch (status) {
    case 'Available':
      return 'bg-emerald-100/85 text-[#14532D] border-emerald-700/25';
    case 'Limited Stock':
      return 'bg-amber-100/90 text-amber-900 border-amber-700/30';
    case 'Sold Out':
    default:
      return 'bg-slate-200/85 text-slate-700 border-slate-500/30';
  }
}

export function getStatusDotClasses(status) {
  switch (status) {
    case 'Available':
      return 'bg-emerald-600';
    case 'Limited Stock':
      return 'bg-amber-600';
    case 'Sold Out':
    default:
      return 'bg-slate-500';
  }
}

export function formatCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0';
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function cropLabel(crop, lang = 'en') {
  if (!crop) return '';
  if (typeof crop === 'string') return crop;
  const en = crop.name_en || crop.crop_name || '';
  const kn = crop.name_kn || crop.catalog_name_kn || '';
  if (lang === 'kn' && kn) {
    return kn;
  }
  return en || kn;
}

export function marketLabel(marketOrName, lang = 'en', markets = []) {
  if (!marketOrName) return '';
  if (typeof marketOrName === 'object') {
    if (lang === 'kn' && marketOrName.name_kn) return marketOrName.name_kn;
    return marketOrName.name_en || marketOrName.market_location || '';
  }
  if (lang === 'kn' && Array.isArray(markets) && markets.length > 0) {
    const match = markets.find((m) => m.name_en === marketOrName);
    if (match?.name_kn) return match.name_kn;
  }
  return marketOrName;
}
