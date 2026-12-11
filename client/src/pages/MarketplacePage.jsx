import { useEffect, useState } from 'react';
import { ArrowUpDown, MapPin, Search, Sprout } from 'lucide-react';
import { apiRequest } from '../services/api';
import { CATEGORIES, marketLabel } from '../utils/constants';
import { useLanguage } from '../context/LanguageContext';
import { useReferenceData } from '../hooks/useReferenceData';
import CropCard from '../components/CropCard';
import CropContactModal from '../components/CropContactModal';
import NativeSelect from '../components/NativeSelect';
import { EmptyState, SkeletonCard } from '../components/Feedback';

export default function MarketplacePage() {
  const { lang, t, tCategory } = useLanguage();
  const { markets } = useReferenceData();

  const [crops, setCrops] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [location, setLocation] = useState('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedCrop, setSelectedCrop] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (category !== 'All') params.set('category', category);
        if (location !== 'All') params.set('location', location);
        if (inStockOnly) params.set('inStockOnly', 'true');
        if (sort) params.set('sort', sort);

        const data = await apiRequest(`/crops?${params.toString()}`);
        if (active) {
          setCrops(data.crops || []);
          if (data.locations?.length) {
            setLocations(data.locations);
          }
        }
      } catch (err) {
        if (active) setError(err.message || t('marketplaceLoadErrorDesc'));
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, location, inStockOnly, sort, reloadKey]);

  const resetFilters = () => {
    setSearch('');
    setCategory('All');
    setLocation('All');
    setInStockOnly(false);
    setSort('newest');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8 space-y-4 sm:space-y-6">
      {/* Hero Banner */}
      <section className="glass-card rounded-3xl p-4 sm:p-8 lg:p-10">
        <div className="max-w-3xl">
          <div className="hidden sm:inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-500/20 text-[#14532D] text-xs font-semibold tracking-tight mb-4">
            <Sprout className="w-3.5 h-3.5" />
            <span>{t('heroBadge')}</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#111827] tracking-tight leading-[1.15] mb-3">
            {t('heroTitle')}
          </h1>
          <p className="hidden sm:block text-sm sm:text-base text-[#4B5563] leading-relaxed mb-7">
            {t('heroSubtitle')}
          </p>
        </div>

        {/* Frosted Search Bar */}
        <div className="relative max-w-2xl">
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            className="w-full min-h-[44px] pl-11 pr-4 py-3 rounded-full lg-input text-base sm:text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all"
          />
        </div>
      </section>

      {/* Category Filter Pills (Sticky under navbar on <640px, horizontal scroll on mobile) */}
      <div className="sticky top-[78px] z-30 -mx-4 px-4 py-2 bg-[#F5F7F6]/92 sm:static sm:z-auto sm:mx-0 sm:px-0 sm:py-0 sm:bg-transparent">
        <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar whitespace-nowrap gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                data-lg-interactive=""
                className="lg-pill shrink-0 min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
              >
                {tCategory(cat)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Frosted Filter Toolbar */}
      <section className="glass-card rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <label className="inline-flex items-center gap-2.5 min-h-[44px] px-3.5 py-1.5 rounded-full glass-control text-sm font-medium text-[#111827] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="w-4 h-4 rounded accent-[#14532D]"
            />
            <span>{t('inStockOnly')}</span>
          </label>

          <NativeSelect
            value={location}
            onChange={setLocation}
            icon={MapPin}
            ariaLabel={t('filterByMarketAria')}
            className="w-full sm:w-56"
            options={[
              { value: 'All', label: t('allMarketLocations') },
              ...locations.map((loc) => ({ value: loc, label: marketLabel(loc, lang, markets) })),
            ]}
          />
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          <span className="text-xs font-medium text-[#4B5563] tabular-nums shrink-0">
            {error
              ? '—'
              : loading
                ? t('loading')
                : `${crops.length} ${crops.length === 1 ? t('listingSingular') : t('listingPlural')}`}
          </span>
          <NativeSelect
            value={sort}
            onChange={setSort}
            icon={ArrowUpDown}
            ariaLabel={t('sortCropsAria')}
            className="flex-1 sm:flex-initial sm:w-52"
            options={[
              { value: 'newest', label: t('sortNewest') },
              { value: 'price_asc', label: t('sortPriceAsc') },
              { value: 'price_desc', label: t('sortPriceDesc') },
            ]}
          />
        </div>
      </section>

      {/* Crop Grid */}
      {error ? (
        <EmptyState
          icon={Sprout}
          title={t('marketplaceLoadErrorTitle')}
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
      ) : loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : crops.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t('noCropsTitle')}
          description={t('noCropsDesc')}
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[44px] px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              {t('resetFilters')}
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {crops.map((crop) => (
            <CropCard key={crop.id} crop={crop} onContact={setSelectedCrop} />
          ))}
        </div>
      )}

      <CropContactModal crop={selectedCrop} onClose={() => setSelectedCrop(null)} />
    </div>
  );
}
