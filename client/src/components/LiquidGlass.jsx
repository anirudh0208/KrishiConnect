import { useEffect, useId, useRef, useState } from 'react';

const SCALE = 12;
const MAX_CACHED_MAPS = 8;
const mapCache = new Map();

/**
 * Builds a rounded-rect displacement map: near-neutral in the centre, growing
 * toward the rim so the backdrop appears bent at the edges.
 * Red channel drives X, green drives Y (feDisplacementMap).
 */
function buildDisplacementMap(width, height) {
  const w = Math.max(2, Math.round(width));
  const h = Math.max(2, Math.round(height));
  const key = `${w}x${h}`;
  const cached = mapCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const inset = Math.max(6, Math.min(w, h) * 0.5);

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const toLeft = x;
      const toRight = w - 1 - x;
      const toTop = y;
      const toBottom = h - 1 - y;
      const edge = Math.min(toLeft, toRight, toTop, toBottom);
      const t = Math.max(0, 1 - edge / inset);
      const strength = t * t * 127;
      const dirX = edge === toLeft ? 1 : edge === toRight ? -1 : 0;
      const dirY = edge === toTop ? 1 : edge === toBottom ? -1 : 0;
      const i = (y * w + x) * 4;
      data[i] = 128 + dirX * strength;
      data[i + 1] = 128 + dirY * strength;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }

  ctx.putImageData(image, 0, 0);
  const url = canvas.toDataURL('image/png');
  if (mapCache.size >= MAX_CACHED_MAPS) mapCache.clear();
  mapCache.set(key, url);
  return url;
}

/**
 * Liquid Glass surface with SVG refraction, for at most a few elements per
 * viewport (navbar shell, toasts). Falls back to the class's own CSS glass when
 * the mode is not 'full' or the element has no measurable size.
 */
export default function LiquidGlass({ children, className = '', ...rest }) {
  const ref = useRef(null);
  const rawId = useId();
  const filterId = `lg-refract-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [mode, setMode] = useState(() => document.documentElement.dataset.glass || 'lite');
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Follow mode changes (dev override, QA switching) without a reload.
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setMode(root.dataset.glass || 'lite'));
    observer.observe(root, { attributes: true, attributeFilter: ['data-glass'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ w: Math.round(width), h: Math.round(height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const map =
    mode === 'full' && size.w > 40 && size.h > 16 ? buildDisplacementMap(size.w, size.h) : '';
  const backdropFilter = map
    ? `url(#${filterId}) blur(var(--lg-blur-bar)) saturate(var(--lg-sat))`
    : undefined;

  return (
    <div
      ref={ref}
      {...rest}
      className={className}
      style={backdropFilter ? { backdropFilter, WebkitBackdropFilter: backdropFilter } : undefined}
    >
      {children}
      {map && (
        <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
          <filter id={filterId} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage
              href={map}
              x="0"
              y="0"
              width={size.w}
              height={size.h}
              preserveAspectRatio="none"
              result="lens"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="lens"
              scale={SCALE}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </svg>
      )}
    </div>
  );
}