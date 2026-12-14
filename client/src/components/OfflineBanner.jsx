import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function OfflineBanner() {
  const { t } = useLanguage();
  const [offline, setOffline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine === false : false
  );

  useEffect(() => {
    const handleOffline = () => setOffline(true);
    const handleOnline = () => setOffline(false);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
      <div
        role="status"
        className="glass-card rounded-2xl px-4 py-2.5 border border-amber-500/30 bg-amber-500/10 flex items-center gap-2.5 text-xs sm:text-sm text-amber-950"
      >
        <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
        <span>{t('offlineBanner')}</span>
      </div>
    </div>
  );
}
