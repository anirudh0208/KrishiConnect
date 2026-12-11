import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Package, Phone, Share2, User } from 'lucide-react';
import {
  cropLabel,
  formatCurrency,
  getStatusBadgeClasses,
  getStatusDotClasses,
} from '../utils/constants';
import { formatDate, getStaleDays, timeAgo } from '../utils/dates';
import { shareCropListing } from '../utils/share';
import { useLanguage } from '../context/LanguageContext';

export default function CropCard({ crop, onContact }) {
  const { lang, t, tCategory, tStatus, tUnit } = useLanguage();
  const staleDays = getStaleDays(crop.updated_at);
  const freshnessText = timeAgo(crop.updated_at, lang);

  return (
    <article className="glass-card rounded-3xl p-5 flex flex-col justify-between transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_18px_38px_rgba(15,23,42,0.09)]">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium glass-recessed text-[#4B5563]">
            {tCategory(crop.category)}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClasses(
              crop.status
            )}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotClasses(crop.status)}`} />
            {tStatus(crop.status)}
          </span>
        </div>

        <h2 className="text-lg font-semibold text-[#111827] tracking-tight leading-snug mb-1">
          <Link
            to={`/crop/${crop.id}`}
            className="hover:text-[#14532D] hover:underline focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none rounded"
          >
            {cropLabel(crop, lang)}
          </Link>
        </h2>

        <div className="flex items-baseline gap-1 mb-4 tabular-nums">
          <span className="text-2xl font-bold text-[#14532D] tracking-tight">
            {formatCurrency(crop.price)}
          </span>
          <span className="text-sm text-[#4B5563]">/ {tUnit(crop.unit)}</span>
        </div>

        <div className="space-y-2 text-sm text-[#4B5563] border-t border-slate-200/70 pt-3.5">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#166534]/70 shrink-0" />
            <span className="tabular-nums">
              {t('availableLabel')}{' '}
              <strong className="text-[#111827] font-medium">
                {crop.quantity} {tUnit(crop.unit)}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#166534]/70 shrink-0" />
            <span className="tabular-nums">
              {t('harvestedLabel')} {formatDate(crop.harvest_date, lang)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-[#166534]/70 shrink-0" />
            <span className="truncate">{crop.farmer_name}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#166534]/70 shrink-0" />
            <span className="truncate">
              {lang === 'kn' && crop.market_name_kn ? crop.market_name_kn : crop.market_location}
            </span>
          </div>
          {(staleDays > 3 || freshnessText) && (
            <div className="flex items-center gap-2 pt-0.5">
              <Clock className="w-3.5 h-3.5 text-[#166534]/70 shrink-0" />
              {staleDays > 3 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/12 text-amber-800 border border-amber-500/25">
                  {t('notUpdatedForDays', { days: staleDays })}
                </span>
              ) : (
                <span className="text-xs text-[#4B5563]">{freshnessText}</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onContact(crop)}
          className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm glass-btn-primary transition-all duration-200 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
        >
          <Phone className="w-4 h-4" />
          <span>{t('contactFarmer')}</span>
        </button>
        <button
          type="button"
          onClick={() => shareCropListing({ crop, lang, t, tUnit })}
          aria-label={t('shareBtn')}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full text-sm font-medium glass-btn-secondary transition-all duration-200 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>{t('shareBtn')}</span>
        </button>
      </div>
    </article>
  );
}
