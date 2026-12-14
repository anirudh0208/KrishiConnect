import { Component } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { TRANSLATIONS } from '../context/LanguageContext';

function readPreferredLang() {
  try {
    const saved = localStorage.getItem('krishiconnect_lang');
    return saved === 'kn' ? 'kn' : 'en';
  } catch {
    return 'en';
  }
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Error captured by boundary fallback UI without leaking sensitive details
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = readPreferredLang();
    const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;

    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-[#F5F7F6] text-[#111827]">
        <div className="w-full max-w-md glass-elevated rounded-3xl p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-800 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827]">
            {dict.errorBoundaryTitle || TRANSLATIONS.en.errorBoundaryTitle}
          </h1>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            {dict.errorBoundaryDesc || TRANSLATIONS.en.errorBoundaryDesc}
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={this.handleReload}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{dict.reloadPageBtn || TRANSLATIONS.en.reloadPageBtn}</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full text-sm font-medium glass-btn-secondary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none cursor-pointer"
            >
              {dict.backToMarketplace || TRANSLATIONS.en.backToMarketplace}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
