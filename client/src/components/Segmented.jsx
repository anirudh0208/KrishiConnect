import { useCallback, useEffect, useRef, useState } from 'react';

const ARROW_STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Shared segmented control: a recessed track with a glass thumb that slides
 * between options. Exposed as an ARIA radiogroup with a roving tabindex and
 * arrow-key support, so it keeps the behaviour of the buttons it replaces.
 */
export default function Segmented({
  items,
  value,
  onChange,
  ariaLabel,
  className = '',
  itemClassName = '',
}) {
  const trackRef = useRef(null);
  const itemRefs = useRef(new Map());
  const [thumb, setThumb] = useState({ left: 0, width: 0 });
  const activeIndex = items.findIndex((item) => item.value === value);
  const itemsKey = items.map((item) => `${item.value}:${item.label}`).join('\0');

  const measure = useCallback(() => {
    const active = itemRefs.current.get(value);
    if (!active) return;
    setThumb({ left: active.offsetLeft, width: active.offsetWidth });
  }, [value, itemsKey]);

  useEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts?.ready) return undefined;
    let active = true;
    document.fonts.ready.then(() => {
      if (active) measure();
    });
    return () => {
      active = false;
    };
  }, [measure]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !trackRef.current) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, [measure]);

  const handleKeyDown = (event) => {
    const step = ARROW_STEP[event.key];
    if (!step) return;
    event.preventDefault();
    const current = activeIndex === -1 ? 0 : activeIndex;
    const next = (current + step + items.length) % items.length;
    const nextValue = items[next].value;
    onChange(nextValue);
    itemRefs.current.get(nextValue)?.focus();
  };

  return (
    <div
      ref={trackRef}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={`lg-segmented ${className}`}
    >
      <span
        aria-hidden="true"
        className="lg-segmented-thumb"
        style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
      />
      {items.map((item) => {
        const checked = item.value === value;
        return (
          <button
            key={item.value}
            ref={(node) => {
              if (node) itemRefs.current.set(item.value, node);
              else itemRefs.current.delete(item.value);
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(item.value)}
            data-lg-interactive=""
            className={`lg-segmented-item px-3 ${itemClassName}`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}