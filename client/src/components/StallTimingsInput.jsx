import { useId } from 'react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Dual time-input group (from / to) for stall operating hours.
 */
export default function StallTimingsInput({
  from,
  to,
  onChange,
  error = '',
  errorId,
  required = true,
}) {
  const { t } = useLanguage();
  const baseId = useId();
  const fromId = `${baseId}-from`;
  const toId = `${baseId}-to`;
  const labelId = `${baseId}-label`;

  const inputClass = `w-full min-h-[44px] px-3.5 py-2 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
    error ? 'border-red-400 focus:ring-red-500/25' : 'focus:ring-emerald-500/30'
  }`;

  return (
    <div role="group" aria-labelledby={labelId}>
      <span id={labelId} className="block text-sm font-medium text-[#111827] mb-1.5">
        {t('stallTimings')}
      </span>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={fromId} className="block text-xs font-medium text-[#4B5563] mb-1">
            {t('stallFromLabel')}
          </label>
          <input
            id={fromId}
            type="time"
            value={from}
            onChange={(e) => onChange({ from: e.target.value, to })}
            aria-describedby={error ? errorId : undefined}
            aria-invalid={Boolean(error)}
            className={inputClass}
            required={required}
          />
        </div>
        <div>
          <label htmlFor={toId} className="block text-xs font-medium text-[#4B5563] mb-1">
            {t('stallToLabel')}
          </label>
          <input
            id={toId}
            type="time"
            value={to}
            onChange={(e) => onChange({ from, to: e.target.value })}
            aria-describedby={error ? errorId : undefined}
            aria-invalid={Boolean(error)}
            className={inputClass}
            required={required}
          />
        </div>
      </div>
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
