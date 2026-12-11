import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Package,
  Phone,
  Share2,
  Sprout,
  User,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import {
  cropLabel,
  formatCurrency,
  getStatusBadgeClasses,
  getStatusDotClasses,
} from '../utils/constants';
import { formatDate, getStaleDays, timeAgo } from '../utils/dates';
import { shareCropListing } from '../utils/share';
import { useLanguage } from '../context/LanguageContext';
import CropContactModal from '../components/CropContactModal';
import { EmptyState } from '../components/Feedback';

export default function CropDetailPage() {
  const { id } = useParams();
  const { lang, t, tCategory, tStatus, tUnit } = useLanguage();

  const [crop, setCrop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [contactOpen, setContactOpen] = useState(false);

  const loadCrop = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setError('');
    try {
      const data = await apiRequest(`/crops/${encodeURIComponent(id)}`);
      setCrop(data.crop || null);
      if (!data.crop) {
        setNotFound(true);
      }
    } catch (err) {
      if (err?.status === 404 || err?.code === 'INVALID_ID') {
        setNotFound(true);
      } else {
        setError(err?.message || t('listingLoadErrorDesc'));
      }
      setCrop(null);
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    loadCrop();
  }, [loadCrop]);

  const staleDays = crop ? getStaleDays(crop.updated_at) : 0;
  const freshnessText = crop ? timeAgo(crop.updated_at, lang) : '';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      <div>
        <Link
          to="/"
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium glass-btn-secondary transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('backToMarketplace')}</span>
        </Link>
      </div>

      {loading ? (
        <div className="glass-card rounded-3xl p-6 sm:p-8 animate-pulse space-y-4">
          <div className="flex justify-between">
            <div className="h-6 w-28 bg-black/[0.06] rounded-full" />
            <div className="h-6 w-24 bg-black/[0.06] rounded-full" />
          </div>
          <div className="h-8 w-2/3 bg-black/[0.07] rounded-lg" />
          <div className="h-10 w-1/3 bg-black/[0.07] rounded-lg" />
          <div className="space-y-3 border-t border-slate-200/70 pt-4">
            <div className="h-4 w-1/2 bg-black/[0.05] rounded" />
            <div className="h-4 w-2/5 bg-black/[0.05] rounded" />
            <div className="h-4 w-3/5 bg-black/[0.05] rounded" />
          </div>
          <div className="flex gap-3 pt-2">
            <div className="h-11 flex-1 bg-black/[0.07] rounded-2xl" />
            <div className="h-11 w-28 bg-black/[0.07] rounded-2xl" />
          </div>
        </div>
      ) : notFound ? (
        <EmptyState
          icon={Sprout}
          title={t('listingNotFoundTitle')}
          description={t('listingNotFoundDesc')}
          action={
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('backToMarketplace')}</span>
            </Link>
          }
        />
      ) : error ? (
        <EmptyState
          icon={AlertCircle}
          title={t('listingLoadErrorTitle')}
          description={error}
          action={
            <button
              type="button"
              onClick={loadCrop}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              {t('tryAgain')}
            </button>
          }
        />
      ) : (
        <article className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="flex items-start justify-between gap-2 mb-4">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium glass-recessed text-[#4B5563]">
              {tCategory(crop.category)}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-md ${getStatusBadgeClasses(
                crop.status
              )}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotClasses(crop.status)}`} />
              {tStatus(crop.status)}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight leading-snug mb-1.5">
            {cropLabel(crop, lang)}
          </h1>

          <div className="flex items-baseline gap-1.5 mb-5 tabular-nums">
            <span className="text-3xl sm:text-4xl font-bold text-[#14532D] tracking-tight">
              {formatCurrency(crop.price)}
            </span>
            <span className="text-base text-[#4B5563]">/ {tUnit(crop.unit)}</span>
          </div>

          {crop.description && (
            <div className="mb-5 rounded-2xl glass-recessed p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-1">
                {t('listingDescriptionLabel')}
              </p>
              <p className="text-sm text-[#111827] leading-relaxed">{crop.description}</p>
            </div>
          )}

          <div className="space-y-3 text-sm text-[#4B5563] border-t border-slate-200/70 pt-4">
            <div className="flex items-center gap-2.5">
              <Package className="w-4 h-4 text-[#166534]/70 shrink-0" />
              <span className="tabular-nums">
                {t('availableLabel')}{' '}
                <strong className="text-[#111827] font-medium">
                  {crop.quantity} {tUnit(crop.unit)}
                </strong>
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-[#166534]/70 shrink-0" />
              <span className="tabular-nums">
                {t('harvestedLabel')} {formatDate(crop.harvest_date, lang)}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <User className="w-4 h-4 text-[#166534]/70 shrink-0" />
              <span>{crop.farmer_name}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="w-4 h-4 text-[#166534]/70 shrink-0" />
              <span>
                {lang === 'kn' && crop.market_name_kn ? crop.market_name_kn : crop.market_location}
              </span>
            </div>
            {crop.stall_timings && (
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#166534]/70 shrink-0" />
                <span>
                  {t('stallTimings')}: {crop.stall_timings}
                </span>
              </div>
            )}
            {(staleDays > 3 || freshnessText) && (
              <div className="flex items-center gap-2.5 pt-0.5">
                <Clock className="w-4 h-4 text-[#166534]/70 shrink-0" />
                {staleDays > 3 ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/12 text-amber-800 border border-amber-500/25">
                    {t('notUpdatedForDays', { days: staleDays })}
                  </span>
                ) : (
                  <span className="text-xs text-[#4B5563]">{freshnessText}</span>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-medium glass-btn-primary transition-all duration-200 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>{t('contactFarmer')}</span>
            </button>
            <button
              type="button"
              onClick={() => shareCropListing({ crop, lang, t, tUnit })}
              className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-medium glass-btn-secondary transition-all duration-200 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{t('shareListingBtn')}</span>
            </button>
          </div>
        </article>
      )}

      <CropContactModal
        crop={contactOpen ? crop : null}
        onClose={() => setContactOpen(false)}
      />
    </div>
  );
}
