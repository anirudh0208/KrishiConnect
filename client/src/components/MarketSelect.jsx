import { MapPin } from 'lucide-react';
import NativeSelect from './NativeSelect';
import { marketLabel } from '../utils/constants';
import { useLanguage } from '../context/LanguageContext';

export default function MarketSelect({
  markets = [],
  value = '',
  isOther = false,
  onChange,
  ariaLabel,
  id,
  ariaDescribedBy,
  ariaInvalid = false,
  required = true,
  className = '',
}) {
  const { lang, t } = useLanguage();

  const knownMatch = markets.some((m) => m.name_en === value);
  const showOtherInput = isOther || (Boolean(value) && markets.length > 0 && !knownMatch);
  const selectValue = showOtherInput ? '__other__' : value;

  const options = [
    ...markets.map((m) => ({
      value: m.name_en,
      label: marketLabel(m, lang),
    })),
    {
      value: '__other__',
      label: t('otherMarketOption'),
    },
  ];

  const handleSelectChange = (nextVal) => {
    if (nextVal === '__other__') {
      onChange({ market_location: showOtherInput ? value : '', market_is_other: true });
    } else {
      onChange({ market_location: nextVal, market_is_other: false });
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <NativeSelect
        id={id}
        value={selectValue}
        onChange={handleSelectChange}
        icon={MapPin}
        placeholder={t('selectMarketPlaceholder')}
        ariaLabel={ariaLabel || t('marketLocationLabel')}
        ariaDescribedBy={ariaDescribedBy}
        ariaInvalid={ariaInvalid}
        className="w-full"
        options={options}
      />
      {showOtherInput && (
        <input
          type="text"
          maxLength={80}
          value={value}
          onChange={(e) => onChange({ market_location: e.target.value, market_is_other: true })}
          placeholder={t('otherMarketPlaceholder')}
          aria-label={t('otherMarketPlaceholder')}
          aria-describedby={ariaDescribedBy}
          aria-invalid={ariaInvalid}
          className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl lg-input text-base sm:text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 transition-all ${
            ariaInvalid ? 'border-red-400 focus:ring-red-500/25' : 'focus:ring-emerald-500/30'
          }`}
          required={required}
        />
      )}
    </div>
  );
}
