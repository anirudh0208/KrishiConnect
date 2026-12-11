import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageToggle from '../components/LanguageToggle';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const baseId = useId();
  const phoneId = `${baseId}-phone`;
  const phoneErrId = `${baseId}-phone-error`;
  const passwordId = `${baseId}-password`;
  const passwordErrId = `${baseId}-password-error`;

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    let normalizedPhone = phone.replace(/[\s-]/g, '');
    if (normalizedPhone.startsWith('+91')) normalizedPhone = normalizedPhone.slice(3);
    else if (normalizedPhone.startsWith('91') && normalizedPhone.length === 12) normalizedPhone = normalizedPhone.slice(2);
    else if (normalizedPhone.startsWith('0') && normalizedPhone.length === 11) normalizedPhone = normalizedPhone.slice(1);

    const nextErrors = {};
    if (!/^\d{10}$/.test(normalizedPhone)) {
      nextErrors.phone = t('invalidPhoneError');
    }
    if (!password) {
      nextErrors.password = t('passwordRequiredError');
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login(normalizedPhone, password);
      showToast(t('loginSuccessToast'));
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || t('loginFailedError'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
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
              className="w-10 h-10 rounded-xl object-cover shadow-sm"
            />
            <div>
              <h1 className="text-xl font-bold text-[#111827] tracking-tight">
                {t('farmerLoginTitle')}
              </h1>
              <p className="text-xs text-[#4B5563] mt-0.5">{t('farmerLoginSubtitle')}</p>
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
              <label htmlFor={phoneId} className="block text-sm font-medium text-[#111827] mb-1.5">
                {t('phoneNumberLabel')}
              </label>
              <input
                id={phoneId}
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: '' }));
                }}
                placeholder={t('phonePlaceholder')}
                aria-describedby={fieldErrors.phone ? phoneErrId : undefined}
                aria-invalid={Boolean(fieldErrors.phone)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.phone
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {fieldErrors.phone && (
                <p id={phoneErrId} className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.phone}
                </p>
              )}
            </div>

            <div>
              <label htmlFor={passwordId} className="block text-sm font-medium text-[#111827] mb-1.5">
                {t('passwordLabel')}
              </label>
              <input
                id={passwordId}
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder={t('passwordPlaceholder')}
                aria-describedby={fieldErrors.password ? passwordErrId : undefined}
                aria-invalid={Boolean(fieldErrors.password)}
                className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl glass-recessed text-base sm:text-sm text-[#111827] placeholder:text-gray-400 focus:bg-white/85 focus:outline-none focus:ring-2 transition-all ${
                  fieldErrors.password
                    ? 'border-red-400 focus:ring-red-500/25'
                    : 'focus:ring-emerald-500/30'
                }`}
                required
              />
              {fieldErrors.password && (
                <p id={passwordErrId} className="mt-1.5 text-xs font-medium text-red-700">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-medium glass-btn-primary disabled:opacity-60 transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{submitting ? t('signingInBtn') : t('signInBtn')}</span>
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-200/70 text-xs text-[#4B5563] space-y-1.5">
            {import.meta.env.VITE_SHOW_DEMO_CREDS === 'true' && (
              <p className="tabular-nums">
                {t('demoAccountPrefix')}{' '}
                <strong className="text-[#111827]">9845012345</strong> /{' '}
                <strong className="text-[#111827]">farmer123</strong>
              </p>
            )}
            <p className="flex flex-wrap items-center gap-1">
              <span>{t('newHerePrompt')}</span>
              <Link
                to="/register"
                className="min-h-[44px] inline-flex items-center text-[#14532D] font-semibold hover:underline focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none rounded"
              >
                {t('createAccountLink')}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
