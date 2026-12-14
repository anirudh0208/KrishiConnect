import { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

/**
 * Styled native <select> control preserving the GlassSelect props API
 * for reliable mobile picker and screen-reader behavior.
 */
export default function NativeSelect({
  value,
  onChange,
  options = [],
  placeholder,
  icon: Icon = null,
  disabled = false,
  ariaLabel,
  id,
  ariaDescribedBy,
  ariaInvalid = false,
  className = '',
}) {
  const { t } = useLanguage();
  const resolvedPlaceholder = placeholder || t('selectPlaceholder');

  const normalizedOptions = useMemo(
    () =>
      options.map((opt) =>
        typeof opt === 'object' && opt !== null
          ? { value: opt.value, label: opt.label }
          : { value: opt, label: String(opt) }
      ),
    [options]
  );

  const hasMatch = normalizedOptions.some((o) => String(o.value) === String(value ?? ''));

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      {Icon && (
        <Icon
          aria-hidden="true"
          className="w-4 h-4 text-[#166534] pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 z-10"
        />
      )}
      <select
        id={id}
        value={hasMatch ? String(value) : ''}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        onChange={(e) => {
          const nextRaw = e.target.value;
          const matched = normalizedOptions.find((o) => String(o.value) === nextRaw);
          onChange?.(matched ? matched.value : nextRaw);
        }}
        className={`w-full min-h-[44px] appearance-none ${
          Icon ? 'pl-10' : 'pl-4'
        } pr-10 py-2 rounded-full lg-select text-base sm:text-sm font-medium transition-all focus-visible:ring-2 focus-visible:ring-emerald-500/25 focus:outline-none ${
          ariaInvalid ? 'border-red-400 focus-visible:ring-red-500/25' : ''
        } ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'} ${
          hasMatch ? 'text-[#111827]' : 'text-[#4B5563]'
        }`}
        style={{
          WebkitAppearance: 'none',
          MozAppearance: 'none',
          appearance: 'none',
        }}
      >
        {(!hasMatch || placeholder) && (
          <option value="" disabled hidden={hasMatch}>
            {resolvedPlaceholder}
          </option>
        )}
        {normalizedOptions.map((opt) => (
          <option key={String(opt.value)} value={String(opt.value)} className="text-[#111827] bg-white">
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="w-4 h-4 text-slate-500 pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
      />
    </div>
  );
}
