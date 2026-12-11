import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { cropLabel, formatCurrency, getStatusBadgeClasses } from '../utils/constants';
import { formatDate, getStaleDays, timeAgo } from '../utils/dates';
import { shareCropListing } from '../utils/share';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import Modal from './Modal';

function normalizeWhatsAppPhone(phone) {
  let digits = String(phone || '').replace(/[^\d]/g, '');
  digits = digits.replace(/^0+/, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits;
}

function normalizeTelPhone(phone) {
  return String(phone || '').replace(/[\s-]/g, '');
}

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'F';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CropContactModal({ crop, onClose }) {
  const { showToast } = useToast();
  const { lang, t, tCategory, tStatus, tUnit } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [contact, setContact] = useState(null);
  const [loadingContact, setLoadingContact] = useState(false);
  const [contactError, setContactError] = useState('');
  const requestSeqRef = useRef(0);

  const loadContact = useCallback(async (cropId) => {
    if (!cropId) return;
    const seq = ++requestSeqRef.current;
    setLoadingContact(true);
    setContactError('');
    try {
      const data = await apiRequest(`/crops/${cropId}/contact`);
      if (requestSeqRef.current === seq) {
        setContact(data);
      }
    } catch (err) {
      if (requestSeqRef.current === seq) {
        setContact(null);
        setContactError(err.message || t('contactLoadError'));
      }
    } finally {
      if (requestSeqRef.current === seq) {
        setLoadingContact(false);
      }
    }
  }, [t]);

  useEffect(() => {
    setCopied(false);
    setContact(null);
    setContactError('');
    if (crop?.id) {
      loadContact(crop.id);
    }
    return () => {
      requestSeqRef.current += 1;
    };
  }, [crop?.id, loadContact]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const farmerName = crop ? contact?.farmer_name || crop.farmer_name : '';
  const stallTimings = crop ? contact?.stall_timings || crop.stall_timings : '';
  const farmerPhone = contact?.farmer_phone || '';
  const staleDays = crop ? getStaleDays(crop.updated_at) : 0;
  const freshnessText = crop ? timeAgo(crop.updated_at, lang) : '';

  const waPhone = normalizeWhatsAppPhone(farmerPhone);
  const telPhone = normalizeTelPhone(farmerPhone);
  const marketDisplayName = crop
    ? lang === 'kn' && crop.market_name_kn
      ? crop.market_name_kn
      : crop.market_location
    : '';
  const unitDisplay = crop ? tUnit(crop.unit) : '';
  const waMessage = crop
    ? encodeURIComponent(
        t('whatsappMessage', {
          farmer: farmerName,
          crop: cropLabel(crop, lang),
          price: formatCurrency(crop.price),
          unit: unitDisplay,
          market: marketDisplayName,
        })
      )
    : '';
  const mapsUrl = crop
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${crop.market_location}, Karnataka, India`
      )}`
    : '#';

  const handleCopyPhone = async () => {
    if (!farmerPhone) return;
    try {
      await navigator.clipboard.writeText(farmerPhone);
      setCopied(true);
      showToast(t('copiedPhoneToast', { phone: farmerPhone }));
    } catch {
      showToast(t('copyPhoneFailed'), 'error');
    }
  };

  const isAvailable = crop?.status === 'Available';
  const dotClasses = isAvailable
    ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.75)]'
    : crop?.status === 'Limited Stock'
      ? 'bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]'
      : 'bg-slate-400';

  return (
    <Modal open={Boolean(crop)} onClose={onClose} labelledBy="modal-crop-title">
      {crop && (
        <>
          {/* Seamless Sticky Header */}
          <div className="sticky top-0 z-10 bg-white/85 backdrop-blur-2xl px-6 pt-5 pb-3.5 border-b border-slate-200/70 flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100/90 text-slate-600 border border-slate-200/60 mb-1.5">
                {tCategory(crop.category)}
              </span>
              <h2 id="modal-crop-title" className="text-xl font-bold text-slate-900 tracking-tight">
                {cropLabel(crop, lang)}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-11 h-11 -mr-1.5 -mt-1 inline-flex items-center justify-center rounded-full bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/70 text-slate-600 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
              aria-label={t('closeModalAria')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 pt-5">
            {/* Elevated Emerald-Tinted Price Highlight Card */}
            <div className="flex items-center justify-between gap-3 bg-gradient-to-br from-emerald-50/90 to-white border border-emerald-200/60 rounded-2xl p-4 mb-4">
              <div>
                <p className="text-[11px] text-emerald-800/75 uppercase tracking-wider font-semibold">
                  {t('currentPrice')}
                </p>
                <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                  <span className="text-3xl font-bold text-emerald-950 tracking-tight">
                    {formatCurrency(crop.price)}
                  </span>
                  <span className="text-sm font-medium text-slate-600">/ {unitDisplay}</span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-sm ${getStatusBadgeClasses(
                  crop.status
                )}`}
              >
                <span className={`w-2 h-2 rounded-full ${dotClasses}`} />
                {tStatus(crop.status)}
              </span>
            </div>

            {crop.description && (
              <p className="text-sm text-slate-600 leading-relaxed mb-4">{crop.description}</p>
            )}

            {/* Mini Bento Info Tiles: Quantity & Harvest Date */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="bg-slate-50/90 border border-slate-200/60 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                  <Package className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{t('availableQty')}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 tabular-nums">
                  {crop.quantity} {unitDisplay}
                </p>
              </div>

              <div className="bg-slate-50/90 border border-slate-200/60 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>{t('harvestDate')}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 tabular-nums">
                  {formatDate(crop.harvest_date, lang)}
                </p>
              </div>
            </div>

            {/* Unified Farmer Profile Card + One-Click Google Maps Directions */}
            <div className="bg-slate-50/80 border border-slate-200/60 rounded-2xl p-3.5 mb-5 flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-emerald-900/10 text-emerald-800 font-semibold text-sm flex items-center justify-center shrink-0">
                {getInitials(farmerName)}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-600 uppercase tracking-wider">
                      {t('localGrower')}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 truncate">{farmerName}</p>
                  </div>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-white/90 hover:bg-white text-emerald-800 border border-emerald-600/20 shadow-xs transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{t('getDirections')}</span>
                    <ExternalLink className="w-3 h-3 opacity-70" />
                  </a>
                </div>
                <div className="space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">{marketDisplayName}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span className="truncate">
                      {t('stallTimings')}: {stallTimings}
                    </span>
                  </div>
                  {(staleDays > 3 || freshnessText) && (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      {staleDays > 3 ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/12 text-amber-800 border border-amber-500/25">
                          {t('notUpdatedForDays', { days: staleDays })}
                        </span>
                      ) : (
                        <span>{freshnessText}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Primary & Secondary Action Pills */}
            {loadingContact ? (
              <div className="space-y-2.5 animate-pulse" aria-label={t('loadingContactDetails')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="h-11 rounded-full bg-slate-200/80" />
                  <div className="h-11 rounded-full bg-slate-200/80" />
                </div>
                <div className="h-11 rounded-full bg-slate-200/70" />
              </div>
            ) : contactError ? (
              <div className="rounded-2xl border border-red-500/25 bg-red-500/10 p-4 text-center space-y-3">
                <div className="inline-flex items-center gap-2 text-sm font-medium text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{contactError}</span>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => loadContact(crop.id)}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/80 shadow-xs transition-all active:scale-[0.98] cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t('tryAgain')}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={`tel:${telPhone}`}
                    className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-full text-sm font-medium bg-gradient-to-b from-emerald-700 to-emerald-800 hover:from-emerald-800 hover:to-emerald-900 text-white border border-emerald-800/40 shadow-md shadow-emerald-900/15 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{t('callFarmer')}</span>
                  </a>
                  <a
                    href={`https://wa.me/${waPhone}?text=${waMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 inline-flex items-center justify-center gap-2 px-4 rounded-full text-sm font-medium bg-[#E7F8EE] hover:bg-[#D5F3E2] text-[#157A43] border border-[#157A43]/20 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t('whatsapp')}</span>
                  </a>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className={`w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-full text-sm font-medium border transition-all active:scale-[0.98] cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none ${
                    copied
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 border-slate-200/80'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-700" />
                      <span>{t('copied')}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-500" />
                      <span className="tabular-nums">
                        {t('copyPhoneNumber')} ({farmerPhone})
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => shareCropListing({ crop, lang, t, tUnit })}
              className="mt-2.5 w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-full text-sm font-medium bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 border border-slate-200/80 transition-all active:scale-[0.98] cursor-pointer focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
            >
              <Share2 className="w-4 h-4 text-slate-500" />
              <span>{t('shareListingBtn')}</span>
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
