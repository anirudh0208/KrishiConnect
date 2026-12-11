import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const openModalStack = [];
let bodyLockCount = 0;
let savedBodyOverflow = '';

function lockBodyScroll() {
  if (bodyLockCount === 0) {
    savedBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  bodyLockCount += 1;
}

function unlockBodyScroll() {
  bodyLockCount = Math.max(0, bodyLockCount - 1);
  if (bodyLockCount === 0) {
    document.body.style.overflow = savedBodyOverflow;
  }
}

function getFocusableElements(container) {
  if (!container) return [];
  const candidates = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));
  return candidates.filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    if (el.closest('[aria-hidden="true"]') && el.closest('[aria-hidden="true"]') !== container) {
      return false;
    }
    return el.getClientRects().length > 0 || getComputedStyle(el).position === 'fixed';
  });
}

/**
 * Accessible glassmorphic modal dialog with focus trapping, focus return,
 * Escape-to-close, backdrop-click-to-close, and body scroll locking.
 */
export default function Modal({
  open,
  onClose,
  labelledBy,
  describedBy,
  maxWidthClass = 'max-w-lg',
  panelClassName = '',
  initialFocusRef = null,
  children,
}) {
  const modalId = useId();
  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const initialFocusRefHolder = useRef(initialFocusRef);
  const previousFocusRef = useRef(null);
  const mouseDownOnBackdropRef = useRef(false);

  onCloseRef.current = onClose;
  initialFocusRefHolder.current = initialFocusRef;

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openModalStack.push(modalId);
    lockBodyScroll();

    const rafId = requestAnimationFrame(() => {
      const target = initialFocusRefHolder.current?.current;
      if (target && panelRef.current?.contains(target)) {
        target.focus();
        return;
      }
      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        panelRef.current?.focus();
      }
    });

    const handleKeyDown = (e) => {
      const isTopMost = openModalStack[openModalStack.length - 1] === modalId;
      if (!isTopMost) return;

      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        e.preventDefault();
        onCloseRef.current?.();
        return;
      }

      if (e.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = getFocusableElements(panel);
        if (focusables.length === 0) {
          e.preventDefault();
          panel.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;

        if (!panel.contains(active)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
          return;
        }

        if (e.shiftKey) {
          if (active === first || active === panel) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      const idx = openModalStack.lastIndexOf(modalId);
      if (idx !== -1) {
        openModalStack.splice(idx, 1);
      }
      unlockBodyScroll();

      const prev = previousFocusRef.current;
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        prev.focus();
      }
    };
  }, [open, modalId]);

  if (!open) return null;

  const handleBackdropMouseDown = (e) => {
    mouseDownOnBackdropRef.current = e.target === backdropRef.current;
  };

  const handleBackdropClick = (e) => {
    if (e.target === backdropRef.current && mouseDownOnBackdropRef.current) {
      onCloseRef.current?.();
    }
    mouseDownOnBackdropRef.current = false;
  };

  return createPortal(
    <div
      ref={backdropRef}
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgb(15_23_42_/_0.28)] backdrop-blur-[3px] p-4"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`lg-modal w-full max-h-[90vh] overflow-y-auto animate-glass-in focus:outline-none ${maxWidthClass} ${panelClassName}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
