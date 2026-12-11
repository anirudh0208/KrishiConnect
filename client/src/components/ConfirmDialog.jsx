import { useId, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import Modal from './Modal';
import { useLanguage } from '../context/LanguageContext';

/**
 * Translated confirmation dialog built on top of the shared Modal component.
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = true,
  loading = false,
}) {
  const { t } = useLanguage();
  const titleId = useId();
  const descId = useId();
  const cancelBtnRef = useRef(null);

  return (
    <Modal
      open={open}
      onClose={onCancel}
      labelledBy={titleId}
      describedBy={description ? descId : undefined}
      maxWidthClass="max-w-md"
      initialFocusRef={cancelBtnRef}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            {destructive && (
              <div className="w-10 h-10 rounded-full bg-red-500/12 border border-red-500/20 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
            )}
            <div>
              <h2 id={titleId} className="text-lg font-bold text-[#111827] tracking-tight">
                {title}
              </h2>
              {description && (
                <p id={descId} className="text-sm text-[#4B5563] mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="w-11 h-11 -mr-2 -mt-2 inline-flex items-center justify-center rounded-full glass-recessed hover:bg-slate-200/60 text-slate-600 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer shrink-0"
            aria-label={t('closeModalAria')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2 rounded-full text-sm font-medium glass-btn-secondary disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
          >
            {cancelLabel || t('cancelBtn')}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`min-h-[44px] px-5 py-2 rounded-full text-sm disabled:opacity-60 transition-all active:scale-[0.98] focus:outline-none cursor-pointer ${
              destructive
                ? 'lg-btn-danger focus-visible:ring-2 focus-visible:ring-red-500/40'
                : 'glass-btn-primary focus-visible:ring-2 focus-visible:ring-emerald-500/30'
            }`}
          >
            {confirmLabel || t('deleteBtn')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
