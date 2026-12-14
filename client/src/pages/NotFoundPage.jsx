import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { EmptyState } from '../components/Feedback';

export default function NotFoundPage() {
  const { t } = useLanguage();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <EmptyState
        icon={Compass}
        title={t('notFoundTitle')}
        description={t('notFoundDesc')}
        action={
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium glass-btn-primary active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus:outline-none"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t('backToMarketplace')}</span>
          </Link>
        }
      />
    </div>
  );
}
