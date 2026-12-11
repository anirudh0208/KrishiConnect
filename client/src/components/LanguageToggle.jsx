import Segmented from './Segmented';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle({ className = '' }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <Segmented
      ariaLabel={t('languageSelectorAria')}
      className={className}
      itemClassName="text-xs font-semibold min-w-[44px]"
      value={lang}
      onChange={setLang}
      items={[
        { value: 'en', label: 'EN' },
        { value: 'kn', label: 'ಕನ್ನಡ' },
      ]}
    />
  );
}