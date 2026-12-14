import { useEffect, useId, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Info, TrendingUp } from 'lucide-react';
import { apiRequest } from '../services/api';
import { cropLabel, formatCurrency, marketLabel } from '../utils/constants';
import { formatDate } from '../utils/dates';
import { useLanguage } from '../context/LanguageContext';
import NativeSelect from '../components/NativeSelect';
import Segmented from '../components/Segmented';
import { EmptyState } from '../components/Feedback';

const DAY_WINDOWS = [7, 14, 30];

function GlassChartTooltip({ active, payload, unit, lang, t }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const count = Number(row.reportCount || 0);
  const unitLabel = unit ? ` / ${unit}` : '';

  return (
    <div className="glass-elevated rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 min-w-[170px]">
      <p className="font-semibold text-[#111827] tabular-nums">{formatDate(row.date, lang)}</p>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="flex items-center gap-1.5 text-[#4B5563]">
          <span className="w-2 h-2 rounded-full bg-[#166534]" />
          {t('medianPriceLabel')}
        </span>
        <span className="font-semibold text-[#111827]">
          {formatCurrency(row.median)}
          {unitLabel}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 tabular-nums">
        <span className="flex items-center gap-1.5 text-[#4B5563]">
          <span className="w-2 h-2 rounded-full bg-emerald-500/40" />
          {t('minMaxRangeLabel')}
        </span>
        <span className="font-medium text-[#111827]">
          {formatCurrency(row.min)} – {formatCurrency(row.max)}
          {unitLabel}
        </span>
      </div>
      <div className="pt-1 border-t border-slate-200/70 flex items-center justify-between gap-4 tabular-nums text-[#4B5563]">
        <span>{t('totalReportsLabel')}</span>
        <span className="font-semibold text-[#14532D]">
          {count} {count === 1 ? t('reportSingular') : t('reportPlural')}
        </span>
      </div>
    </div>
  );
}

export default function TrendPage() {
  const { lang, t, tUnit } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const cropSelectId = useId();
  const marketSelectId = useId();

  const initialCropParam = searchParams.get('crop') || '';
  const initialMarketParam = searchParams.get('market') || 'all';
  const rawDaysParam = Number(searchParams.get('days'));
  const initialDays = DAY_WINDOWS.includes(rawDaysParam) ? rawDaysParam : 30;

  const [options, setOptions] = useState({ crops: [], markets: [], cropMarkets: {} });
  const [optionsLoaded, setOptionsLoaded] = useState(false);
  const [selectedCrop, setSelectedCrop] = useState(initialCropParam);
  const [selectedMarket, setSelectedMarket] = useState(initialMarketParam || 'all');
  const [days, setDays] = useState(initialDays);

  const [trendData, setTrendData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await apiRequest('/price-trends/options');
        if (!active) return;
        const crops = Array.isArray(data?.crops) ? data.crops : [];
        const markets = Array.isArray(data?.markets) ? data.markets : [];
        const cropMarkets = data?.cropMarkets || {};
        setOptions({ crops, markets, cropMarkets });

        if (crops.length > 0) {
          const validKeys = new Set(crops.map((c) => c.key));
          setSelectedCrop((prev) => {
            if (prev && validKeys.has(prev)) return prev;
            if (initialCropParam && validKeys.has(initialCropParam)) return initialCropParam;
            return validKeys.has('coffee') ? 'coffee' : crops[0].key;
          });
        } else {
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          setError(err.message || t('trendsLoadError'));
          setLoading(false);
        }
      } finally {
        if (active) setOptionsLoaded(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const cropSelectOptions = useMemo(
    () =>
      options.crops.map((crop) => ({
        value: crop.key,
        label: cropLabel(crop, lang),
      })),
    [options.crops, lang]
  );

  const availableMarketNames = useMemo(() => {
    const specific = options.cropMarkets?.[selectedCrop];
    if (Array.isArray(specific) && specific.length > 0) {
      return specific;
    }
    return options.markets.map((m) => m.name_en);
  }, [options, selectedCrop]);

  const marketSelectOptions = useMemo(
    () => [
      { value: 'all', label: t('allMarkets') },
      ...availableMarketNames.map((name) => ({
        value: name,
        label: marketLabel(name, lang, options.markets),
      })),
    ],
    [availableMarketNames, lang, options.markets, t]
  );

  useEffect(() => {
    if (selectedMarket !== 'all' && !availableMarketNames.includes(selectedMarket)) {
      setSelectedMarket('all');
    }
  }, [availableMarketNames, selectedMarket]);

  useEffect(() => {
    if (!selectedCrop) return;
    const nextParams = new URLSearchParams();
    nextParams.set('crop', selectedCrop);
    if (selectedMarket && selectedMarket !== 'all') {
      nextParams.set('market', selectedMarket);
    }
    if (days !== 30) {
      nextParams.set('days', String(days));
    }
    setSearchParams(nextParams, { replace: true });
  }, [selectedCrop, selectedMarket, days, setSearchParams]);

  useEffect(() => {
    if (!selectedCrop) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          crop: selectedCrop,
          market: selectedMarket || 'all',
          days: String(days),
        });
        const data = await apiRequest(`/price-trends?${params.toString()}`);
        if (active) setTrendData(data);
      } catch (err) {
        if (active) {
          setTrendData(null);
          setError(err.message || t('trendsLoadError'));
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedCrop, selectedMarket, days]);

  const chartData = useMemo(() => {
    if (!trendData?.points) return [];
    return trendData.points.map((point) => ({
      date: point.date,
      shortDate: formatDate(point.date, lang),
      median: point.median,
      min: point.min,
      max: point.max,
      range: [point.min, point.max],
      reportCount: point.reportCount,
    }));
  }, [trendData, lang]);

  const selectedCropObj = useMemo(
    () => options.crops.find((c) => c.key === selectedCrop) || null,
    [options.crops, selectedCrop]
  );

  const latestPoint =
    trendData?.points && trendData.points.length > 0
      ? trendData.points[trendData.points.length - 1]
      : null;

  const hasChange = trendData && trendData.changePercent !== null && trendData.changePercent !== undefined;
  const changeValue = hasChange ? Number(trendData.changePercent) : null;
  const changeColorClass =
    changeValue === null
      ? 'text-[#4B5563]'
      : changeValue > 0
        ? 'text-[#14532D]'
        : changeValue < 0
          ? 'text-red-600'
          : 'text-[#4B5563]';

  const dayLabelKey = (d) => (d === 7 ? 'days7Label' : d === 14 ? 'days14Label' : 'days30Label');

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header & Controls */}
      <section className="glass-card rounded-3xl p-4 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] tracking-tight">
              {t('trendsTitle')}
            </h1>
            <p className="text-sm text-[#4B5563] mt-1.5 max-w-2xl">{t('trendsSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:items-end gap-3 w-full lg:w-auto">
            <div>
              <label htmlFor={cropSelectId} className="block text-xs font-medium text-[#4B5563] mb-1.5 pl-1">
                {t('selectCrop')}
              </label>
              <NativeSelect
                id={cropSelectId}
                value={selectedCrop}
                onChange={setSelectedCrop}
                ariaLabel={t('selectCrop')}
                disabled={cropSelectOptions.length === 0}
                placeholder={t('selectCropPlaceholder')}
                className="w-full lg:w-48"
                options={cropSelectOptions}
              />
            </div>

            <div>
              <label htmlFor={marketSelectId} className="block text-xs font-medium text-[#4B5563] mb-1.5 pl-1">
                {t('marketLocation')}
              </label>
              <NativeSelect
                id={marketSelectId}
                value={selectedMarket}
                onChange={setSelectedMarket}
                ariaLabel={t('marketLocation')}
                className="w-full lg:w-52"
                options={marketSelectOptions}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-1 shrink-0">
              <span className="block text-xs font-medium text-[#4B5563] mb-1.5 pl-1">
                {t('timeWindowLabel')}
              </span>
              <Segmented
                ariaLabel={t('timeWindowLabel')}
                className="w-full lg:w-auto min-h-[44px]"
                itemClassName="flex-1 lg:flex-initial text-xs sm:text-sm"
                value={days}
                onChange={setDays}
                items={DAY_WINDOWS.map((d) => ({ value: d, label: t(dayLabelKey(d)) }))}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Plain-language reliability note */}
      <div className="glass-card rounded-2xl px-4 py-3 border-amber-500/30 bg-amber-500/10 flex items-center gap-2.5 text-xs sm:text-sm text-amber-900">
        <Info className="w-4 h-4 text-amber-700 shrink-0" />
        <span>{t('trendsReliabilityNote')}</span>
      </div>

      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 glass-card rounded-3xl" />
            ))}
          </div>
          <div className="h-80 glass-card rounded-3xl" />
        </div>
      ) : optionsLoaded && options.crops.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title={t('noReportsTitle')}
          description={t('noReportsDesc')}
        />
      ) : error || !trendData ? (
        <EmptyState
          icon={TrendingUp}
          title={t('loadErrorTitle')}
          description={error || t('trendsLoadError')}
        />
      ) : (
        <>
          {/* 4 Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card rounded-3xl p-5 transition-all duration-300 hover:-translate-y-0.5">
              <p className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
                {t('latestMedianLabel')}
              </p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums tracking-tight mt-2">
                {latestPoint ? (
                  <>
                    {formatCurrency(latestPoint.median)}
                    {trendData.unit && (
                      <span className="text-sm font-normal text-[#4B5563]"> / {tUnit(trendData.unit)}</span>
                    )}
                  </>
                ) : (
                  '—'
                )}
              </p>
              <p className="text-xs text-[#4B5563] mt-1.5 truncate">
                {selectedMarket === 'all'
                  ? t('allMarkets')
                  : marketLabel(selectedMarket, lang, options.markets)}
              </p>
            </div>

            <div className="glass-card rounded-3xl p-5 transition-all duration-300 hover:-translate-y-0.5">
              <p className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
                {t('periodChangeLabel')}
              </p>
              <p className={`text-2xl font-bold tabular-nums tracking-tight mt-2 ${changeColorClass}`}>
                {changeValue !== null
                  ? `${changeValue > 0 ? '+' : ''}${changeValue}%`
                  : '—'}
              </p>
              <p className="text-xs text-[#4B5563] mt-1.5">{t('fromFirstToLatest')}</p>
            </div>

            <div className="glass-card rounded-3xl p-5 transition-all duration-300 hover:-translate-y-0.5">
              <p className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
                {t('totalReportsLabel')}
              </p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums tracking-tight mt-2">
                {trendData.reportCount}
              </p>
              <p className="text-xs text-[#4B5563] mt-1.5">
                {t('dayWindowSummary', { days })}
              </p>
            </div>

            <div className="glass-card rounded-3xl p-5 transition-all duration-300 hover:-translate-y-0.5">
              <p className="text-[11px] font-semibold text-[#4B5563] uppercase tracking-wider">
                {t('lastReportDateLabel')}
              </p>
              <p className="text-2xl font-bold text-[#111827] tabular-nums tracking-tight mt-2">
                {trendData.lastReportDate ? formatDate(trendData.lastReportDate, lang) : '—'}
              </p>
              <p className="text-xs text-[#4B5563] mt-1.5 truncate">
                {selectedCropObj ? cropLabel(selectedCropObj, lang) : selectedCrop}
              </p>
            </div>
          </section>

          {/* Chart or Clear Insufficient-Data State */}
          {trendData.insufficientData ? (
            <EmptyState
              icon={TrendingUp}
              title={trendData.reportCount === 0 ? t('noReportsTitle') : t('insufficientDataTitle')}
              description={trendData.reportCount === 0 ? t('noReportsDesc') : t('insufficientDataDesc')}
            />
          ) : (
            <section className="glass-card rounded-3xl p-4 sm:p-7">
              <div className="mb-4 sm:mb-5">
                <h2 className="text-base sm:text-lg font-semibold text-[#111827] tracking-tight">
                  {selectedCropObj ? cropLabel(selectedCropObj, lang) : selectedCrop} —{' '}
                  {t('trendChartTitle')} ({t(dayLabelKey(days))})
                </h2>
                <p className="text-xs text-[#4B5563] mt-0.5">{t('trendChartSubtitle')}</p>
              </div>

              <div className="h-64 sm:h-80 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} margin={{ top: 10, right: 8, left: 0, bottom: 5 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(15, 23, 42, 0.06)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortDate"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#4B5563' }}
                      tickMargin={8}
                      minTickGap={28}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#4B5563' }}
                      tickFormatter={(val) => `₹${val}`}
                      domain={['auto', 'auto']}
                      width={46}
                    />
                    <Tooltip
                      content={
                        <GlassChartTooltip
                          unit={trendData.unit ? tUnit(trendData.unit) : ''}
                          lang={lang}
                          t={t}
                        />
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                    <Area
                      type="monotone"
                      dataKey="range"
                      name={t('minMaxRangeLabel')}
                      stroke="none"
                      fill="#166534"
                      fillOpacity={0.14}
                      activeDot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="median"
                      name={t('medianPriceLabel')}
                      stroke="#166534"
                      strokeWidth={2.5}
                      dot={{ r: 2.5, fill: '#166534', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#14532D', stroke: '#FFFFFF', strokeWidth: 2 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
