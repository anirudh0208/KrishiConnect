import { cropLabel, formatCurrency } from './constants.js';

export function buildCropShareUrl(
  cropId,
  origin = typeof window !== 'undefined' ? window.location?.origin : ''
) {
  return origin ? `${origin}/crop/${cropId}` : `/crop/${cropId}`;
}

export function buildCropShareData({ crop, lang, t, tUnit, origin }) {
  const url = buildCropShareUrl(crop.id, origin);
  const cropName = cropLabel(crop, lang);
  const marketName =
    lang === 'kn' && crop.market_name_kn ? crop.market_name_kn : crop.market_location;
  const priceText = formatCurrency(crop.price);
  const unitText = typeof tUnit === 'function' ? tUnit(crop.unit) : crop.unit;

  const summary = t('shareListingSummary')
    .replace('{crop}', cropName)
    .replace('{price}', priceText)
    .replace('{unit}', unitText)
    .replace('{market}', marketName);

  const messageWithUrl = t('shareListingText')
    .replace('{crop}', cropName)
    .replace('{price}', priceText)
    .replace('{unit}', unitText)
    .replace('{market}', marketName)
    .replace('{url}', url);

  return {
    title: cropName,
    summary,
    text: messageWithUrl,
    url,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(messageWithUrl)}`,
  };
}

export async function shareCropListing({ crop, lang, t, tUnit }) {
  const { title, summary, url, whatsappUrl } = buildCropShareData({ crop, lang, t, tUnit });

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text: summary, url });
      return { method: 'web-share' };
    } catch (err) {
      if (err?.name === 'AbortError') {
        return { method: 'cancelled' };
      }
    }
  }

  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  }
  return { method: 'whatsapp', url: whatsappUrl };
}
