import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, Sprout } from 'lucide-react';
import { cropLabel } from '../utils/constants';
import { useLanguage } from '../context/LanguageContext';

export default function CropPicker({
  crops = [],
  value,
  onSelectCatalog,
  onSelectOther,
  ariaLabel,
  id,
  ariaDescribedBy,
  ariaInvalid = false,
  className = '',
}) {
  const { lang, t, tUnit } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 280, openUp: false });

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchInputRef = useRef(null);
  const optionRefs = useRef([]);
  const listboxId = useId();

  const isOther = value === '__other__';
  const selectedCrop = useMemo(
    () => (!isOther && value ? crops.find((c) => c.key === value) || null : null),
    [crops, value, isOther]
  );

  const filteredCrops = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return crops;
    return crops.filter((c) => {
      const en = String(c.name_en || '').toLowerCase();
      const kn = String(c.name_kn || '').toLowerCase();
      const aliases = String(c.aliases || '').toLowerCase();
      return en.includes(term) || kn.includes(term) || aliases.includes(term);
    });
  }, [crops, query]);

  const totalOptions = filteredCrops.length + 1; // +1 for "Other crop"

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;
    const estimatedMenuHeight = 320;
    const spaceBelow = viewportHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < estimatedMenuHeight && spaceAbove > spaceBelow;

    const minWidth = Math.max(rect.width, 260);
    const maxWidth = viewportWidth - 24;
    const width = Math.min(minWidth, maxWidth);
    const left = Math.min(Math.max(12, rect.left), viewportWidth - width - 12);

    setCoords({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left,
      width,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return undefined;
    updatePosition();
    setHighlightedIndex(0);
    const focusTimer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);

    const handleReposition = () => updatePosition();
    const handleClickOutside = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) {
        return;
      }
      setOpen(false);
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [open]);

  useEffect(() => {
    if (open && highlightedIndex >= 0 && optionRefs.current[highlightedIndex]) {
      optionRefs.current[highlightedIndex].scrollIntoView({ block: 'nearest' });
    }
  }, [open, highlightedIndex]);

  const handleChooseCatalog = (item) => {
    onSelectCatalog(item);
    setQuery('');
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleChooseOther = () => {
    onSelectOther();
    setQuery('');
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleMenuKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % totalOptions);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + totalOptions) % totalOptions);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredCrops.length) {
        handleChooseCatalog(filteredCrops[highlightedIndex]);
      } else if (highlightedIndex === filteredCrops.length) {
        handleChooseOther();
      }
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const displayLabel = isOther
    ? t('otherCropOption')
    : selectedCrop
      ? cropLabel(selectedCrop, lang)
      : t('selectCropPlaceholder');

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel || t('cropLabelField')}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[44px] inline-flex items-center justify-between gap-2.5 px-3.5 py-2 rounded-2xl glass-recessed text-base sm:text-sm font-medium text-[#111827] hover:bg-white/85 transition-all focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer ${
          ariaInvalid ? 'border-red-400 focus-visible:ring-red-500/25' : ''
        } ${open ? 'ring-2 ring-emerald-500/30 bg-white/85' : ''} ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          <Sprout className="w-4 h-4 text-[#166534] shrink-0" />
          <span className={`truncate ${!selectedCrop && !isOther ? 'text-[#4B5563] font-normal' : ''}`}>
            {displayLabel}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#14532D]' : ''
          }`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleMenuKeyDown}
            style={{
              position: 'fixed',
              top: coords.openUp ? undefined : coords.top,
              bottom: coords.openUp ? window.innerHeight - coords.top : undefined,
              left: coords.left,
              width: coords.width,
            }}
            className={`z-[70] lg-menu rounded-2xl p-2 animate-glass-in ${
              coords.openUp ? 'origin-bottom' : 'origin-top'
            }`}
          >
            <div className="relative mb-1.5">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setHighlightedIndex(0);
                }}
                placeholder={t('searchCropInputPlaceholder')}
                className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <div
              id={listboxId}
              role="listbox"
              className="glass-scroll max-h-60 overflow-y-auto overscroll-contain space-y-0.5"
            >
              {filteredCrops.length === 0 ? (
                <div className="px-3 py-2.5 text-xs text-[#4B5563]">
                  {t('noMatchingCatalogCrops')}
                </div>
              ) : (
                filteredCrops.map((item, idx) => {
                  const isSelected = !isOther && item.key === value;
                  const isHighlighted = idx === highlightedIndex;
                  const secondary = lang === 'kn' ? item.name_en : item.name_kn;

                  return (
                    <button
                      key={item.key}
                      ref={(el) => {
                        optionRefs.current[idx] = el;
                      }}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleChooseCatalog(item)}
                      className={`w-full min-h-[44px] text-left rounded-xl px-3.5 py-2 text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer focus:outline-none ${
                        isSelected
                          ? 'bg-emerald-600/15 text-emerald-950 font-semibold'
                          : isHighlighted
                            ? 'bg-emerald-500/10 text-emerald-950'
                            : 'text-[#111827] hover:bg-emerald-500/10'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="truncate font-medium">{cropLabel(item, lang)}</span>
                        {secondary && (
                          <span className="text-xs text-[#4B5563] truncate">({secondary})</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-[#4B5563]">{tUnit(item.default_unit)}</span>
                        {isSelected && <Check className="w-4 h-4 text-emerald-700" />}
                      </div>
                    </button>
                  );
                })
              )}

              <button
                ref={(el) => {
                  optionRefs.current[filteredCrops.length] = el;
                }}
                type="button"
                role="option"
                aria-selected={isOther}
                onMouseEnter={() => setHighlightedIndex(filteredCrops.length)}
                onClick={handleChooseOther}
                className={`w-full min-h-[44px] text-left rounded-xl px-3.5 py-2 text-sm font-medium flex items-center justify-between gap-2 border-t border-slate-200/70 mt-1 pt-2 transition-colors cursor-pointer focus:outline-none ${
                  isOther
                    ? 'bg-emerald-600/15 text-emerald-950 font-semibold'
                    : highlightedIndex === filteredCrops.length
                      ? 'bg-emerald-500/10 text-emerald-950'
                      : 'text-[#14532D] hover:bg-emerald-500/10'
                }`}
              >
                <span>{t('otherCropOption')}</span>
                {isOther && <Check className="w-4 h-4 text-emerald-700 shrink-0" />}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
