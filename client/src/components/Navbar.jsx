import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageToggle from './LanguageToggle';
import LiquidGlass from './LiquidGlass';

export default function Navbar() {
  const { isAuthenticated, farmer, logout } = useAuth();
  const { t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const desktopSegmentedClass = ({ isActive }) =>
    `min-h-[44px] inline-flex items-center px-4 py-1.5 rounded-full text-sm font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none ${
      isActive
        ? 'lg-segmented-active text-[#14532D]'
        : 'text-[#4B5563] hover:text-[#111827]'
    }`;

  const handleLogout = async () => {
    setMobileOpen(false);
    navigate('/');
    await logout();
  };

  return (
    <header className="fixed top-3 inset-x-0 z-40 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <LiquidGlass className="glass-navbar rounded-[22px] px-3 sm:px-5 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link
            to="/"
            className="min-h-[44px] flex items-center gap-3 shrink-0 group focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none rounded-xl"
          >
            <img
              src="/logo.png"
              alt={t('logoAlt')}
              className="w-10 h-10 rounded-xl object-cover shadow-sm transition-transform duration-200 group-hover:scale-105"
            />
            <div>
              <span className="font-bold text-[#111827] text-base tracking-tight block leading-none">
                {t('brandName')}
              </span>
              <span className="text-[11px] text-[#4B5563] hidden lg:block mt-0.5 leading-none">
                {t('brandSubtitle')}
              </span>
            </div>
          </Link>

          {/* Segmented nav: the active tab is styled directly by .lg-segmented-active */}
          <div className="hidden md:block">
            <nav aria-label={t('primaryNavAria')} className="items-center gap-0.5 lg-segmented">
              {[
                { to: '/', end: true, label: t('navMarketplace') },
                { to: '/prices', label: t('navPriceBoard') },
                { to: '/trends', label: t('navPriceTrends') },
              ].map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={desktopSegmentedClass}>
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right cluster */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <LanguageToggle />
            {isAuthenticated ? (
              <div className="flex items-center gap-1.5">
                <Link
                  to="/dashboard"
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-medium bg-emerald-500/12 text-[#14532D] hover:bg-emerald-500/20 border border-emerald-600/20 transition-colors active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>{farmer?.full_name?.split(' ')[0] || t('navDashboard')}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium text-[#4B5563] hover:text-[#111827] hover:bg-black/[0.04] border border-transparent transition-colors cursor-pointer active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('navLogout')}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="min-h-[44px] inline-flex items-center glass-btn-secondary px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                >
                  {t('navLogin')}
                </Link>
                <Link
                  to="/register"
                  className="min-h-[44px] inline-flex items-center glass-btn-primary px-4 py-2 rounded-full text-sm font-medium transition-all active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
                  data-lg-interactive=""
                >
                  {t('navRegister')}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile controls */}
          <div className="md:hidden flex items-center gap-2">
            <LanguageToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl glass-control text-[#111827] active:scale-[0.96] transition-transform focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
              aria-label={t('toggleMenuAria')}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </LiquidGlass>

        {/* Collapsible mobile drawer, same surface family */}
        {mobileOpen && (
          <div className="md:hidden mt-2 glass-navbar rounded-[22px] p-3 flex flex-col gap-1.5 max-h-[calc(100vh-6rem)] overflow-y-auto animate-glass-in">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `min-h-[44px] flex items-center px-4 rounded-xl text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-white/70 text-[#14532D] shadow-sm'
                    : 'text-[#4B5563] hover:bg-white/50'
                }`
              }
              onClick={() => setMobileOpen(false)}
            >
              {t('navMarketplace')}
            </NavLink>
            <NavLink
              to="/prices"
              className={({ isActive }) =>
                `min-h-[44px] flex items-center px-4 rounded-xl text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-white/70 text-[#14532D] shadow-sm'
                    : 'text-[#4B5563] hover:bg-white/50'
                }`
              }
              onClick={() => setMobileOpen(false)}
            >
              {t('navPriceBoard')}
            </NavLink>
            <NavLink
              to="/trends"
              className={({ isActive }) =>
                `min-h-[44px] flex items-center px-4 rounded-xl text-base font-medium transition-colors ${
                  isActive
                    ? 'bg-white/70 text-[#14532D] shadow-sm'
                    : 'text-[#4B5563] hover:bg-white/50'
                }`
              }
              onClick={() => setMobileOpen(false)}
            >
              {t('navPriceTrends')}
            </NavLink>

            <div className="pt-2 mt-1 border-t border-white/50 flex flex-col gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="min-h-[44px] flex items-center gap-2 px-4 rounded-xl text-base font-medium bg-emerald-500/12 border border-emerald-600/20 text-[#14532D]"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span>{t('navDashboard')}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="min-h-[44px] flex items-center gap-2 text-left px-4 rounded-xl text-base font-medium text-[#4B5563] hover:bg-white/50 border border-transparent"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>{t('navLogout')}</span>
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="min-h-[44px] glass-btn-secondary flex items-center justify-center px-3 rounded-xl text-base font-medium"
                  >
                    {t('navLoginShort')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="min-h-[44px] glass-btn-primary flex items-center justify-center px-3 rounded-xl text-base font-medium"
                  >
                    {t('navRegister')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
