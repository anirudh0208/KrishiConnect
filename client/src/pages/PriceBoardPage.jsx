import { useEffect, useId, useMemo, useState } from 'react';
import { ChevronDown, Clock, MapPin, Phone, Search, TableProperties } from 'lucide-react';
import { apiRequest } from '../services/api';
import {
  CATEGORIES,
  cropLabel,
  formatCurrency,
  getStatusBadgeClasses,
  getStatusDotClasses,
  marketLabel,
} from '../utils/constants';
import { timeAgo } from '../utils/dates';
import { useLanguage } from '../context/LanguageContext';
import { useReferenceData } from '../hooks/useReferenceData';
import CropContactModal from '../components/CropContactModal';
import NativeSelect from '../components/NativeSelect';
import { EmptyState } from '../components/Feedback';

function groupListingsByMarket(listings = []) {
  const groups = new Map();
  for (const listing of listings) {
    const market = listing.market_location || '';
    if (!groups.has(market)) {
      groups.set(market, []);
    }
    groups.get(market).push(listing);
  }
  return [...groups.entries()].map(([name, items]) => ({ name, items }));
}

export default function PriceBoardPage() {
  const { lang, t, tCategory, tStatus, tUnit } = useLanguage();
  const { markets } = useReferenceData();
  const baseId = useId();

  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [market, setMarket] = useState('All');

  const [expandedKey, setExpandedKey] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (category !== 'All') params.set('category', category);
        if (market !== 'All') params.set('market', market);
        const query = params.toString();
        const data = await apiRequest(`/market-rates${query ? `?${query}` : ''}`);
        if (active) {
          setRates(Array.isArray(data.rates) ? data.rates : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || t('priceBoardLoadError'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [category, market, reloadKey]);

  const filteredRates = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return rates;
    return rates.filter((rate) => {
      if (String(rate.crop_name || '').toLowerCase().includes(term)) return true;
      if (String(rate.name_kn || '').toLowerCase().includes(term)) return true;
      return (rate.listings || []).some(
        (listing) =>
          String(listing.farmer_name || '').toLowerCase().includes(term) ||
          String(listing.market_location || '').toLowerCase().includes(term) ||
          String(listing.market_name_kn || '').toLowerCase().includes(term)
      );
    });
  }, [rates, search]);

  const marketOptions = [
    { value: 'All', label: t('allMarketLocations') },
    ...markets.map((item) => ({ value: item.name_en, label: marketLabel(item, lang) })),
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="glass-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              {t('priceBoardTitle')}
            </h1>
            <p className="text-sm text-[#4B5563] mt-1.5">{t('priceBoardSubtitle')}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-auto">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('filterPlaceholder')}
                aria-label={t('filterPlaceholder')}
                className="w-full sm:w-60 min-h-[44px] pl-10 pr-4 py-2 rounded-full glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <NativeSelect
              value={category}
              onChange={setCategory}
              ariaLabel={t('filterByCategoryAria')}
              className="w-full sm:w-44"
              options={CATEGORIES.map((cat) => ({
                value: cat,
                label: cat === 'All' ? t('allCategories') : tCategory(cat),
              }))}
            />
            <NativeSelect
              value={market}
              onChange={setMarket}
              icon={MapPin}
              ariaLabel={t('filterByMarketAria')}
              className="w-full sm:w-56"
              options={marketOptions}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-32 glass-card rounded-3xl" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={TableProperties}
          title={t('loadErrorTitle')}
          description={error}
          action={
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              {t('tryAgain')}
            </button>
          }
        />
      ) : filteredRates.length === 0 ? (
        <EmptyState
          icon={TableProperties}
          title={t('noCropsTitle')}
          description={t('noCropsDesc')}
        />
      ) : (
        <div className="space-y-3">
          {filteredRates.map((rate, index) => {
            const key = `${rate.crop_key}::${rate.unit}`;
            const isExpanded = expandedKey === key;
            const listingsId = `${baseId}-rate-listings-${index}`;
            const marketGroups = isExpanded ? groupListingsByMarket(rate.listings) : [];

            return (
              <article key={key} className="glass-card rounded-3xl p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-semibold text-[#111827] tracking-tight">
                        {cropLabel({ name_en: rate.crop_name, name_kn: rate.name_kn }, lang)}
                      </h2>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium glass-recessed text-[#4B5563]">
                        {tCategory(rate.category)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4B5563] mt-1">
                      {t('ratesRangeLabel')}: {formatCurrency(rate.min)} – {formatCurrency(rate.max)}
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
                      {t('medianPriceLabel')}
                    </p>
                    <p className="text-2xl font-bold text-[#14532D] tabular-nums tracking-tight">
                      {formatCurrency(rate.median)}
                      <span className="text-sm font-normal text-[#4B5563]"> / {tUnit(rate.unit)}</span>
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-200/70 text-sm">
                  <div>
                    <dt className="text-[11px] font-medium text-[#4B5563] uppercase tracking-wider">
                      {t('ratesListingsLabel')}
                    </dt>
                    <dd className="font-semibold text-[#111827] tabular-nums mt-0.5">
                      {rate.listingCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#4B5563] uppercase tracking-wider">
                      {t('ratesMarketsLabel')}
                    </dt>
                    <dd className="font-semibold text-[#111827] tabular-nums mt-0.5">
                      {rate.marketCount}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-medium text-[#4B5563] uppercase tracking-wider">
                      {t('ratesTotalQtyLabel')}
                    </dt>
                    <dd className="font-semibold text-[#111827] tabular-nums mt-0.5">
                      {rate.totalQuantity} {tUnit(rate.unit)}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4">
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#4B5563]">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>
                      {t('ratesLastUpdatedLabel')}: {timeAgo(rate.lastUpdated, lang)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedKey(isExpanded ? null : key)}
                    aria-expanded={isExpanded}
                    aria-controls={listingsId}
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium glass-btn-secondary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                  >
                    <span>
                      {isExpanded
                        ? t('ratesHideListingsBtn')
                        : t(
                            rate.listingCount === 1 ? 'ratesViewListingBtn' : 'ratesViewListingsBtn',
                            { count: rate.listingCount }
                          )}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div id={listingsId} className="mt-4 space-y-4">
                    {marketGroups.map((group) => (
                      <div key={group.name} className="rounded-2xl glass-recessed p-3.5">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <p className="text-xs font-semibold text-[#111827] truncate">
                            {marketLabel(group.name, lang, markets)}
                          </p>
                          <span className="text-[11px] text-[#4B5563] tabular-nums shrink-0">
                            {group.items.length}{' '}
                            {group.items.length === 1 ? t('listingSingular') : t('listingPlural')}
                          </span>
                        </div>

                        <ul className="divide-y divide-slate-200/60">
                          {group.items.map((listing) => (
                            <li
                              key={listing.id}
                              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-[#14532D] tabular-nums">
                                    {formatCurrency(listing.price)}
                                    <span className="font-normal text-xs text-[#4B5563]">
                                      {' '}
                                      / {tUnit(listing.unit)}
                                    </span>
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${getStatusBadgeClasses(
                                      listing.status
                                    )}`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${getStatusDotClasses(
                                        listing.status
                                      )}`}
                                    />
                                    {tStatus(listing.status)}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#4B5563] mt-0.5 truncate">
                                  {listing.farmer_name} • {listing.quantity} {tUnit(listing.unit)} •{' '}
                                  {timeAgo(listing.updated_at, lang)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setSelectedCrop(listing)}
                                className="shrink-0 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium bg-emerald-500/12 text-[#14532D] border border-emerald-600/20 hover:bg-emerald-500/20 transition-all active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>{t('contactShort')}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <CropContactModal crop={selectedCrop} onClose={() => setSelectedCrop(null)} />
    </div>
  );
}
