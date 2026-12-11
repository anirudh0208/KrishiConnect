import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { useReferenceData } from '../hooks/useReferenceData';
import { formatStallTimings } from '../utils/timings';
import LanguageToggle from '../components/LanguageToggle';
import MarketSelect from '../components/MarketSelect';
import StallTimingsInput from '../components/StallTimingsInput';

function normalizePhone(phone) {
  let cleaned = String(phone || '').replace(/[\s-]/g, '');
  if (cleaned.startsWith('+91')) cleaned = cleaned.slice(3);
  else if (cleaned.startsWith('91') && cleaned.length === 12) cleaned = cleaned.slice(2);
  else if (cleaned.startsWith('0') && cleaned.length === 11) cleaned = cleaned.slice(1);
  return cleaned;
}

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const { markets } = useReferenceData();
  const navigate = useNavigate();
  const baseId = useId();

  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    market_location: '',
    market_is_other: false,
    stall_from: '06:00',
    stall_to: '13:30',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const nextErrors = {};
    if (!form.full_name.trim()) {
      nextErrors.full_name = t('validationFullNameRequired');
    }
    const cleanedPhone = normalizePhone(form.phone);
    if (!/^\d{10}$/.test(cleanedPhone)) {
      nextErrors.phone = t('invalidPhoneDetailedError');
    }
    if (!form.market_location.trim()) {
      nextErrors.market_location = t('validationSelectMarket');
    }
    if (!form.stall_from || !form.stall_to) {
      nextErrors.stall_timings = t('validationStallTimingsRequired');
    } else if (form.stall_from >= form.stall_to) {
      nextErrors.stall_timings = t('validationStallTimingsOrder');
    }
    if (form.password.length < 8) {
      nextErrors.password = t('passwordMinLengthError');
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        phone: cleanedPhone,
        market_location: form.market_location.trim(),
        stall_timings: formatStallTimings(form.stall_from, form.stall_to),
        password: form.password,
      });
      showToast(t('registerSuccessToast'));
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || t('registerFailedError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="min-h-[44px] glass-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-[#4B5563] hover:text-[#111827] transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('backToMarketplace')}</span>
          </Link>
          <LanguageToggle />
        </div>

        <div className="glass-elevated rounded-3xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <img
              src="/logo.png"
              alt={t('logoAlt')}
              className="w-10 h-10 rounded-xl object-cover shadow-sm shrink-0"
            />
            <div>
              <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
                {t('registerTitle')}
              </h1>
              <p className="text-sm text-[#4B5563] mt-0.5">{t('registerSubtitle')}</p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor={`${baseId}-full-name`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('fullNameLabel')}
              </label>
              <input
                id={`${baseId}-full-name`}
                type="text"
                name="full_name"
                value={form.full_name}
                onChange={handleChange}
                placeholder={t('fullNamePlaceholder')}
                maxLength={80}
                aria-describedby={fieldErrors.full_name ? `${baseId}-full-name-error` : undefined}
                aria-invalid={Boolean(fieldErrors.full_name)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.full_name
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {fieldErrors.full_name && (
                <p id={`${baseId}-full-name-error`} className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.full_name}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${baseId}-phone`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('phoneNumberLabel')}
              </label>
              <input
                id={`${baseId}-phone`}
                type="tel"
                inputMode="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder={t('phonePlaceholder')}
                aria-describedby={fieldErrors.phone ? `${baseId}-phone-error` : undefined}
                aria-invalid={Boolean(fieldErrors.phone)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.phone
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {fieldErrors.phone && (
                <p id={`${baseId}-phone-error`} className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={`${baseId}-market`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('marketLocationLabel')}
              </label>
              <MarketSelect
                id={`${baseId}-market`}
                markets={markets}
                value={form.market_location}
                isOther={form.market_is_other}
                ariaLabel={t('marketLocationLabel')}
                ariaDescribedBy={fieldErrors.market_location ? `${baseId}-market-error` : undefined}
                ariaInvalid={Boolean(fieldErrors.market_location)}
                onChange={({ market_location, market_is_other }) => {
                  setForm((prev) => ({ ...prev, market_location, market_is_other }));
                  if (fieldErrors.market_location) {
                    setFieldErrors((prev) => ({ ...prev, market_location: '' }));
                  }
                }}
              />
              {fieldErrors.market_location && (
                <p id={`${baseId}-market-error`} className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.market_location}
                </p>
              )}
            </div>

            <StallTimingsInput
              from={form.stall_from}
              to={form.stall_to}
              error={fieldErrors.stall_timings}
              errorId={`${baseId}-timings-error`}
              onChange={({ from, to }) => {
                setForm((prev) => ({ ...prev, stall_from: from, stall_to: to }));
                if (fieldErrors.stall_timings) {
                  setFieldErrors((prev) => ({ ...prev, stall_timings: '' }));
                }
              }}
            />

            <div>
              <label
                htmlFor={`${baseId}-password`}
                className="block text-sm font-medium text-[#111827] mb-1.5"
              >
                {t('passwordLabel')}
              </label>
              <input
                id={`${baseId}-password`}
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder={t('passwordPlaceholder8')}
                aria-describedby={fieldErrors.password ? `${baseId}-password-error` : undefined}
                aria-invalid={Boolean(fieldErrors.password)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.password
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {fieldErrors.password && (
                <p id={`${baseId}-password-error`} className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium glass-btn-primary disabled:opacity-60 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{submitting ? t('creatingAccountBtn') : t('createAccountBtn')}</span>
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-slate-200/70 text-xs text-[#4B5563] flex flex-wrap items-center gap-1">
            <span>{t('alreadyRegisteredPrompt')}</span>
            <Link
              to="/login"
              className="min-h-[44px] inline-flex items-center text-[#14532D] font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none rounded"
            >
              {t('signInHereLink')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
