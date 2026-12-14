import { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Mic,
  MicOff,
  Minus,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { cropLabel, formatCurrency } from '../utils/constants';
import { todayIST } from '../utils/dates';
import { parseVoiceCropInput } from '../utils/voiceCropParser';
import { speakText, stopSpeaking } from '../utils/voiceSpeech';
import { useLanguage, TRANSLATIONS } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { useVoiceInput } from '../hooks/useVoiceInput';
import Modal from './Modal';
import CropPicker from './CropPicker';
import NativeSelect from './NativeSelect';

const VOICE_UNITS = ['kg', 'quintal', 'dozen', 'bunch', 'litre'];

const ERROR_MSG_KEY_BY_CODE = {
  UNSUPPORTED: 'voiceUnsupportedMsg',
  PERMISSION_DENIED: 'voicePermissionDeniedMsg',
  SERVICE_NOT_ALLOWED: 'voiceServiceBlockedMsg',
  NO_SPEECH: 'voiceNoSpeechMsg',
  NO_MICROPHONE: 'voiceNoMicMsg',
  NETWORK_ERROR: 'voiceNetworkErrorMsg',
  UNKNOWN_ERROR: 'voiceUnknownErrorMsg',
};

export default function VoiceAddCropModal({
  open,
  onClose,
  catalogCrops = [],
  markets = [],
  farmerMarketLocation = '',
  onCropCreated,
  onSwitchToManualForm,
}) {
  const { lang, t, tUnit } = useLanguage();
  const { showToast } = useToast();
  const baseId = useId();
  const titleId = `${baseId}-voice-title`;
  const priceInputId = `${baseId}-voice-price`;
  const qtyInputId = `${baseId}-voice-qty`;
  const unitSelectId = `${baseId}-voice-unit`;
  const fallbackInputId = `${baseId}-voice-fallback`;
  const micBtnRef = useRef(null);
  const confirmHeadingRef = useRef(null);

  const [step, setStep] = useState('listening');
  const [muted, setMuted] = useState(false);
  const [fallbackText, setFallbackText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [outlierPrompt, setOutlierPrompt] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const [draft, setDraft] = useState({
    catalog_key: '',
    crop_name: '',
    category: 'Vegetables',
    price: '',
    quantity: '',
    unit: 'kg',
    rawTranscript: '',
    missingFields: [],
  });

  const translateForSpeech = useCallback((speechCode, key, vars) => {
    const dictKey = speechCode === 'kn-IN' ? 'kn' : 'en';
    let str = TRANSLATIONS[dictKey]?.[key] ?? TRANSLATIONS.en[key] ?? key;
    if (vars && typeof vars === 'object') {
      for (const [k, v] of Object.entries(vars)) {
        str = str.replaceAll(`{${k}}`, String(v ?? ''));
      }
    }
    return str;
  }, []);

  const readBackParsedDraft = useCallback(
    (parsedDraft, targetSpeechLang, isMuted) => {
      if (isMuted) return;
      const speechUiLang = targetSpeechLang === 'kn-IN' ? 'kn' : 'en';
      const matchedCrop = catalogCrops.find((c) => c.key === parsedDraft.catalog_key);

      if (
        !matchedCrop ||
        parsedDraft.price === '' ||
        parsedDraft.quantity === '' ||
        !parsedDraft.unit
      ) {
        speakText(translateForSpeech(targetSpeechLang, 'voiceReadbackIncomplete'), {
          lang: targetSpeechLang,
          muted: isMuted,
        });
        return;
      }

      const cropSpoken = cropLabel(matchedCrop, speechUiLang);
      const unitMapKey =
        parsedDraft.unit === 'kg'
          ? 'unitKg'
          : parsedDraft.unit === 'quintal'
            ? 'unitQuintal'
            : parsedDraft.unit === 'dozen'
              ? 'unitDozen'
              : parsedDraft.unit === 'bunch'
                ? 'unitBunch'
                : 'unitLitre';
      const unitSpoken = translateForSpeech(targetSpeechLang, unitMapKey);
      const sentence = translateForSpeech(targetSpeechLang, 'voiceReadbackTemplate', {
        crop: cropSpoken,
        price: parsedDraft.price,
        quantity: parsedDraft.quantity,
        unit: unitSpoken,
      });

      speakText(sentence, { lang: targetSpeechLang, muted: isMuted });
    },
    [catalogCrops, translateForSpeech]
  );

  const applyParsedTranscript = useCallback(
    (rawText, activeSpeechLang, alternatives = []) => {
      let parsed = parseVoiceCropInput(rawText, catalogCrops);
      if (parsed.missingFields.length > 0 && Array.isArray(alternatives) && alternatives.length > 0) {
        for (const alt of alternatives) {
          const candidate = parseVoiceCropInput(alt, catalogCrops);
          if (candidate.missingFields.length < parsed.missingFields.length) {
            parsed = candidate;
            break;
          }
        }
      }
      const nextDraft = {
        catalog_key: parsed.crop ? parsed.crop.key : '',
        crop_name: parsed.crop ? parsed.crop.name_en : '',
        category: parsed.crop ? parsed.crop.category : 'Vegetables',
        price: parsed.price !== null ? String(parsed.price) : '',
        quantity: parsed.quantity !== null ? String(parsed.quantity) : '',
        unit: parsed.unit || 'kg',
        rawTranscript: parsed.rawTranscript,
        missingFields: parsed.missingFields,
      };
      setDraft(nextDraft);
      setFieldErrors({});
      setOutlierPrompt(null);
      setStep('confirm');
      readBackParsedDraft(nextDraft, activeSpeechLang, muted);
    },
    [catalogCrops, muted, readBackParsedDraft]
  );

  const speechLangRef = useRef(lang === 'kn' ? 'kn-IN' : 'en-IN');

  const {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    errorCode,
    speechLang,
    setSpeechLang,
    startListening,
    stopListening,
    abortListening,
    reset: resetVoice,
  } = useVoiceInput({
    appLang: lang,
    onFinalTranscript: (finalText, alternatives) => {
      applyParsedTranscript(finalText, speechLangRef.current, alternatives);
    },
  });

  speechLangRef.current = speechLang;
  const startListeningRef = useRef(startListening);
  startListeningRef.current = startListening;
  const abortListeningRef = useRef(abortListening);
  abortListeningRef.current = abortListening;
  const resetVoiceRef = useRef(resetVoice);
  resetVoiceRef.current = resetVoice;
  const appLangRef = useRef(lang);
  appLangRef.current = lang;

  useEffect(() => {
    if (!open) {
      resetVoiceRef.current();
      stopSpeaking();
      return undefined;
    }

    const initialSpeechLang = appLangRef.current === 'kn' ? 'kn-IN' : 'en-IN';
    setSpeechLang(initialSpeechLang);
    speechLangRef.current = initialSpeechLang;
    setStep('listening');
    setFallbackText('');
    setOutlierPrompt(null);
    setFieldErrors({});
    setDraft({
      catalog_key: '',
      crop_name: '',
      category: 'Vegetables',
      price: '',
      quantity: '',
      unit: 'kg',
      rawTranscript: '',
      missingFields: [],
    });

    if (isSupported) {
      startListeningRef.current(initialSpeechLang);
    }
    return undefined;
  }, [open, isSupported, setSpeechLang]);

  useEffect(() => {
    if (open && step === 'confirm') {
      const rafId = requestAnimationFrame(() => {
        confirmHeadingRef.current?.focus();
      });
      return () => cancelAnimationFrame(rafId);
    }
    return undefined;
  }, [open, step]);

  const handleClose = () => {
    if (submitting) return;
    abortListening();
    stopSpeaking();
    onClose();
  };

  const handleSwitchSpeechLang = (nextSpeechLang) => {
    if (nextSpeechLang === speechLang && step === 'listening' && isListening) {
      return;
    }
    setSpeechLang(nextSpeechLang);
    speechLangRef.current = nextSpeechLang;
    stopSpeaking();
    if (step === 'listening' && isSupported) {
      startListening(nextSpeechLang);
    } else if (step === 'confirm') {
      readBackParsedDraft(draft, nextSpeechLang, muted);
    }
  };

  const handleTryAgain = () => {
    stopSpeaking();
    setOutlierPrompt(null);
    setFieldErrors({});
    setFallbackText('');
    setStep('listening');
    resetVoice();
    if (isSupported) {
      startListening(speechLang);
    }
  };

  const handleToggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      if (next) stopSpeaking();
      return next;
    });
  };

  const handleFallbackParse = (e) => {
    e.preventDefault();
    if (!fallbackText.trim()) return;
    abortListening();
    applyParsedTranscript(fallbackText, speechLang);
  };

  const adjustNumberField = (field, delta, minVal) => {
    setOutlierPrompt(null);
    setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    setDraft((prev) => {
      const current = Number(prev[field]);
      const base = Number.isFinite(current) && prev[field] !== '' ? current : 0;
      const next = Math.max(minVal, Math.min(1000000, Number((base + delta).toFixed(2))));
      return {
        ...prev,
        [field]: String(next),
        missingFields: prev.missingFields.filter((f) => f !== field),
      };
    });
  };

  const submitVoiceCrop = async (confirmPrice = false) => {
    const nextErrors = {};
    if (!draft.catalog_key) {
      nextErrors.crop = t('validationSelectCrop');
    }
    const priceNum = Number(draft.price);
    if (draft.price === '' || !Number.isFinite(priceNum) || priceNum < 0.01 || priceNum > 1000000) {
      nextErrors.price = t('validationPriceRange');
    }
    const qtyNum = Number(draft.quantity);
    if (draft.quantity === '' || !Number.isFinite(qtyNum) || qtyNum < 0 || qtyNum > 1000000) {
      nextErrors.quantity = t('validationQuantityRange');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      speakText(translateForSpeech(speechLang, 'voiceReadbackIncomplete'), {
        lang: speechLang,
        muted,
      });
      return;
    }

    const marketLocation = String(farmerMarketLocation || '').trim();
    const isKnownMarket = markets.some((m) => m.name_en === marketLocation);

    setFieldErrors({});
    setSubmitting(true);
    try {
      const data = await apiRequest('/crops', {
        method: 'POST',
        body: JSON.stringify({
          catalog_key: draft.catalog_key,
          crop_name: draft.crop_name,
          category: draft.category,
          price: priceNum,
          unit: draft.unit,
          quantity: qtyNum,
          status: qtyNum <= 0 ? 'Sold Out' : 'Available',
          harvest_date: todayIST(),
          market_location: marketLocation,
          market_is_other: Boolean(marketLocation) && markets.length > 0 && !isKnownMarket,
          description: '',
          ...(confirmPrice ? { confirm_price: true } : {}),
        }),
      });

      stopSpeaking();
      showToast(t('cropAddedToast', { crop: cropLabel(data.crop, lang) }));
      onCropCreated?.(data.crop);
      onClose();
    } catch (err) {
      if (err.code === 'PRICE_OUTLIER') {
        setOutlierPrompt({
          median: err.median,
          unit: draft.unit,
          submittedPrice: priceNum,
        });
        const unitMapKey =
          draft.unit === 'kg'
            ? 'unitKg'
            : draft.unit === 'quintal'
              ? 'unitQuintal'
              : draft.unit === 'dozen'
                ? 'unitDozen'
                : draft.unit === 'bunch'
                  ? 'unitBunch'
                  : 'unitLitre';
        const warningText = translateForSpeech(speechLang, 'voiceOutlierSpokenWarning', {
          price: err.median,
          unit: translateForSpeech(speechLang, unitMapKey),
          submittedPrice: priceNum,
        });
        speakText(warningText, { lang: speechLang, muted });
      } else {
        showToast(err.message || t('cropSaveFailed'), 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const matchedCropObj = catalogCrops.find((c) => c.key === draft.catalog_key) || null;
  const livePreview = interimTranscript || transcript;
  const errorMessage = errorCode
    ? t(ERROR_MSG_KEY_BY_CODE[errorCode] || 'voiceUnknownErrorMsg')
    : !isSupported
      ? t('voiceUnsupportedMsg')
      : '';

  const cropMissing = !draft.catalog_key || Boolean(fieldErrors.crop);
  const priceMissing = draft.price === '' || Boolean(fieldErrors.price);
  const qtyMissing = draft.quantity === '' || Boolean(fieldErrors.quantity);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      labelledBy={titleId}
      initialFocusRef={step === 'listening' ? micBtnRef : null}
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-2xl px-5 sm:px-6 pt-5 pb-3.5 border-b border-slate-200/70 flex items-center justify-between gap-2">
        <h2 id={titleId} className="text-base sm:text-lg font-bold text-[#111827] tracking-tight leading-snug min-w-0 break-words">
          {t('voiceModalTitle')}
        </h2>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick speech language toggle */}
          <div
            role="group"
            aria-label={t('voiceSpeechLangAria')}
            className="inline-flex items-center p-0.5 rounded-full glass-recessed text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => handleSwitchSpeechLang('en-IN')}
              aria-pressed={speechLang === 'en-IN'}
              className={`min-h-[36px] px-2.5 rounded-full transition-colors cursor-pointer ${
                speechLang === 'en-IN'
                  ? 'bg-white text-[#14532D] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleSwitchSpeechLang('kn-IN')}
              aria-pressed={speechLang === 'kn-IN'}
              className={`min-h-[36px] px-2.5 rounded-full transition-colors cursor-pointer ${
                speechLang === 'kn-IN'
                  ? 'bg-white text-[#14532D] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              ಕನ್ನಡ
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? t('voiceUnmuteAudioAria') : t('voiceMuteAudioAria')}
            aria-pressed={muted}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/70 text-slate-700 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label={t('closeModalAria')}
            className="w-11 h-11 -mr-1.5 inline-flex items-center justify-center rounded-full bg-slate-100/80 hover:bg-slate-200/80 border border-slate-200/70 text-slate-600 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {step === 'listening' ? (
          <div className="space-y-5">
            <div className="text-center space-y-2">
              <p className="text-sm font-medium text-[#111827]">
                {isListening ? t('voiceListeningActive') : t('voiceListeningPrompt')}
              </p>
              <p className="inline-block px-3.5 py-1.5 rounded-full glass-recessed text-xs font-medium text-[#14532D]">
                {t('voiceExamplePrompt')}
              </p>
            </div>

            {/* Large Pulsing Mic Button */}
            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative flex items-center justify-center">
                {isListening && (
                  <>
                    <span
                      aria-hidden="true"
                      className="absolute w-32 h-32 rounded-full bg-emerald-500/20 animate-ping"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute w-28 h-28 rounded-full bg-emerald-500/25"
                    />
                  </>
                )}
                <button
                  ref={micBtnRef}
                  type="button"
                  disabled={!isSupported}
                  onClick={() => (isListening ? stopListening() : startListening(speechLang))}
                  aria-label={isListening ? t('voiceTapToStop') : t('voiceTapToSpeak')}
                  aria-pressed={isListening}
                  className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 focus-visible:ring-4 focus-visible:ring-emerald-500/40 focus:outline-none ${
                    !isSupported
                      ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                      : isListening
                        ? 'bg-gradient-to-b from-emerald-600 to-emerald-800 text-white cursor-pointer'
                        : 'bg-emerald-500/15 hover:bg-emerald-500/25 text-[#14532D] border-2 border-emerald-600/35 cursor-pointer'
                  }`}
                >
                  {isSupported ? <Mic className="w-10 h-10" /> : <MicOff className="w-10 h-10" />}
                </button>
              </div>
              <span className="mt-3 text-xs font-medium text-[#4B5563]">
                {isSupported
                  ? isListening
                    ? t('voiceTapToStop')
                    : t('voiceTapToSpeak')
                  : t('voiceManualFallbackLabel')}
              </span>
            </div>

            {/* Live Transcript Preview */}
            <div
              aria-live="polite"
              className="rounded-2xl glass-recessed px-4 py-3 min-h-[56px] flex flex-col justify-center"
            >
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                {t('voiceTranscriptLabel')}
              </span>
              <p className="text-sm font-medium text-[#111827] mt-0.5 min-h-[20px]">
                {livePreview || '—'}
              </p>
            </div>

            {/* Graceful Error / Unsupported Message */}
            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5"
              >
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Quick Text Fallback (for unsupported browsers, silent environments, or quick testing) */}
            <form onSubmit={handleFallbackParse} className="space-y-2 pt-1 border-t border-slate-200/70">
              <label
                htmlFor={fallbackInputId}
                className="block text-xs font-medium text-[#4B5563]"
              >
                {t('voiceManualFallbackLabel')}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id={fallbackInputId}
                  type="text"
                  value={fallbackText}
                  onChange={(e) => setFallbackText(e.target.value)}
                  placeholder={t('voiceManualFallbackPlaceholder')}
                  className="flex-1 min-h-[48px] px-4 py-2 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
                <button
                  type="submit"
                  disabled={!fallbackText.trim()}
                  className="min-h-[48px] px-5 py-2.5 rounded-full text-sm font-semibold glass-btn-primary disabled:opacity-50 cursor-pointer"
                >
                  {t('voiceParsePhraseBtn')}
                </button>
              </div>
            </form>

            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onSwitchToManualForm?.();
                }}
                className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium text-[#4B5563] hover:text-[#111827] hover:bg-black/[0.04] transition-colors cursor-pointer"
              >
                {t('voiceOpenManualFormBtn')}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3
                ref={confirmHeadingRef}
                tabIndex={-1}
                className="text-base font-bold text-[#111827] focus:outline-none"
              >
                {t('voiceConfirmHeading')}
              </h3>
              <button
                type="button"
                onClick={() => readBackParsedDraft(draft, speechLang, false)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-emerald-500/12 text-[#14532D] border border-emerald-600/20 hover:bg-emerald-500/20 transition-colors cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>{t('voiceReplayBtn')}</span>
              </button>
            </div>

            {draft.rawTranscript && (
              <div className="rounded-2xl glass-recessed px-3.5 py-2 text-xs text-[#4B5563]">
                <span className="font-semibold text-[#111827]">{t('voiceTranscriptLabel')}:</span>{' '}
                “{draft.rawTranscript}”
              </div>
            )}

            {/* HTTP 422 Outlier Warning */}
            {outlierPrompt && (
              <div
                role="alert"
                className="rounded-2xl border border-amber-500/35 bg-amber-500/12 p-4 space-y-3"
              >
                <div className="flex items-start gap-2.5 text-sm font-medium text-amber-950">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <span>
                    {t('priceOutlierPrompt', {
                      price: formatCurrency(outlierPrompt.median),
                      unit: tUnit(outlierPrompt.unit),
                    })}
                  </span>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setOutlierPrompt(null)}
                    className="min-h-[44px] px-4 py-2 rounded-full text-xs font-medium glass-btn-secondary cursor-pointer"
                  >
                    {t('cancelBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => submitVoiceCrop(true)}
                    className="min-h-[44px] px-4 py-2 rounded-full text-xs font-semibold glass-btn-primary disabled:opacity-60 cursor-pointer"
                  >
                    {t('confirmPriceBtn')}
                  </button>
                </div>
              </div>
            )}

            {/* Confirmation Card */}
            <div className="rounded-3xl glass-card p-4 sm:p-5 space-y-4">
              {/* Crop Selector / Display */}
              <div
                className={`rounded-2xl p-3 border ${
                  cropMissing
                    ? 'border-amber-400 bg-amber-50/70'
                    : 'border-slate-200/70 bg-white/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                    {t('cropLabelField')}
                  </span>
                  {matchedCropObj && (
                    <span className="text-sm font-bold text-[#14532D]">
                      {cropLabel(matchedCropObj, lang)}
                    </span>
                  )}
                </div>
                <CropPicker
                  crops={catalogCrops}
                  value={draft.catalog_key}
                  ariaLabel={t('cropLabelField')}
                  ariaInvalid={cropMissing}
                  onSelectCatalog={(item) => {
                    setOutlierPrompt(null);
                    setFieldErrors((pe) => ({ ...pe, crop: '' }));
                    setDraft((prev) => ({
                      ...prev,
                      catalog_key: item.key,
                      crop_name: item.name_en,
                      category: item.category,
                      unit: prev.unit || item.default_unit || 'kg',
                      missingFields: prev.missingFields.filter((f) => f !== 'crop'),
                    }));
                  }}
                  onSelectOther={() => {
                    setFieldErrors((pe) => ({ ...pe, crop: t('validationSelectCrop') }));
                  }}
                />
                {cropMissing && (
                  <p className="mt-1.5 text-xs font-medium text-amber-800">
                    {fieldErrors.crop || t('voiceSelectCropPrompt')}
                  </p>
                )}
              </div>

              {/* Price Stepper */}
              <div
                className={`rounded-2xl p-3 border ${
                  priceMissing
                    ? 'border-amber-400 bg-amber-50/70'
                    : 'border-slate-200/70 bg-white/60'
                }`}
              >
                <label
                  htmlFor={priceInputId}
                  className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-2"
                >
                  {t('priceRupeeLabel')}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => adjustNumberField('price', -5, 1)}
                    aria-label={t('voiceDecreasePriceAria')}
                    className="w-12 h-12 shrink-0 inline-flex items-center justify-center rounded-2xl glass-btn-secondary active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-5 h-5" />
                  </button>
                  <input
                    id={priceInputId}
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0.01"
                    max="1000000"
                    value={draft.price}
                    aria-invalid={priceMissing}
                    onChange={(e) => {
                      setOutlierPrompt(null);
                      setFieldErrors((pe) => ({ ...pe, price: '' }));
                      setDraft((prev) => ({ ...prev, price: e.target.value }));
                    }}
                    className="flex-1 min-w-0 min-h-[48px] px-3 text-center text-xl font-bold text-[#14532D] tabular-nums rounded-2xl glass-recessed focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => adjustNumberField('price', 5, 1)}
                    aria-label={t('voiceIncreasePriceAria')}
                    className="w-12 h-12 shrink-0 inline-flex items-center justify-center rounded-2xl glass-btn-secondary active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
                {priceMissing && (
                  <p className="mt-1.5 text-xs font-medium text-amber-800">
                    {fieldErrors.price || t('voiceMissingFieldHint')}
                  </p>
                )}
              </div>

              {/* Quantity & Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className={`sm:col-span-2 rounded-2xl p-3 border ${
                    qtyMissing
                      ? 'border-amber-400 bg-amber-50/70'
                      : 'border-slate-200/70 bg-white/60'
                  }`}
                >
                  <label
                    htmlFor={qtyInputId}
                    className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-2"
                  >
                    {t('quantityLabel')}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustNumberField('quantity', -5, 0)}
                      aria-label={t('voiceDecreaseQtyAria')}
                      className="w-12 h-12 shrink-0 inline-flex items-center justify-center rounded-2xl glass-btn-secondary active:scale-95 cursor-pointer"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <input
                      id={qtyInputId}
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      min="0"
                      max="1000000"
                      value={draft.quantity}
                      aria-invalid={qtyMissing}
                      onChange={(e) => {
                        setFieldErrors((pe) => ({ ...pe, quantity: '' }));
                        setDraft((prev) => ({ ...prev, quantity: e.target.value }));
                      }}
                      className="flex-1 min-w-0 min-h-[48px] px-3 text-center text-xl font-bold text-[#111827] tabular-nums rounded-2xl glass-recessed focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                    />
                    <button
                      type="button"
                      onClick={() => adjustNumberField('quantity', 5, 0)}
                      aria-label={t('voiceIncreaseQtyAria')}
                      className="w-12 h-12 shrink-0 inline-flex items-center justify-center rounded-2xl glass-btn-secondary active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                  {qtyMissing && (
                    <p className="mt-1.5 text-xs font-medium text-amber-800">
                      {fieldErrors.quantity || t('voiceMissingFieldHint')}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl p-3 border border-slate-200/70 bg-white/60">
                  <label
                    htmlFor={unitSelectId}
                    className="block text-xs font-semibold uppercase tracking-wider text-[#4B5563] mb-2"
                  >
                    {t('unitLabel')}
                  </label>
                  <NativeSelect
                    id={unitSelectId}
                    value={draft.unit}
                    onChange={(val) => {
                      setOutlierPrompt(null);
                      setDraft((prev) => ({ ...prev, unit: val }));
                    }}
                    ariaLabel={t('unitLabel')}
                    className="w-full"
                    options={VOICE_UNITS.map((u) => ({ value: u, label: tUnit(u) }))}
                  />
                </div>
              </div>
            </div>

            {/* Two-Button Finish */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={handleTryAgain}
                className="min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-base font-semibold border border-red-500/35 bg-red-500/12 text-red-800 hover:bg-red-500/20 disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-red-500/30 focus:outline-none cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>{t('voiceTryAgainBtn')}</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => submitVoiceCrop(false)}
                className="min-h-[52px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-base font-semibold bg-gradient-to-b from-emerald-600 to-emerald-800 hover:from-emerald-700 hover:to-emerald-900 text-white shadow-md shadow-emerald-900/15 disabled:opacity-60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/40 focus:outline-none cursor-pointer"
              >
                <Check className="w-5 h-5" />
                <span>{submitting ? t('voicePostingBtn') : t('voiceConfirmAndPostBtn')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
