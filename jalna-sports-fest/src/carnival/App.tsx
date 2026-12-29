import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LanguageGate, languages, useLanguage } from './language';
import { Bracket, SportMark } from './portal';
import MobileAppPage from './mobile-app';
import MatchCentre from './match-centre';
import PublicPages from './public-pages';
import { useLiveSite } from './live';
import { withBase, withoutBase } from './base';

function Privacy() {
  const { t } = useLanguage();
  return <main className="section narrow">
    <p className="eyebrow">{t('YOUR INFORMATION')}</p>
    <h1 className="page-title">{t('Privacy & data')}</h1>
    <div className="panel">
      <h3>{t('What registration collects')}</h3>
      <p>{t('Carnival entry details: the MyJalna user ID, event selection, entry name and participant names, mobile numbers, birth dates, genders, photos, age-proof documents and guardian-consent forms for minors. Optional coach and secondary contacts may also be stored. Sign-in credentials remain managed by MyJalna.')}</p>
      <h3>{t('How information is used')}</h3>
      <p>{t('To identify entrants, check eligibility, prevent repeated entries and organise matches. Public brackets show entry names and results. Contact details, birth dates, photos and identity numbers are restricted.')}</p>
      <h3>{t('Storage and access')}</h3>
      <p>{t('Age proof and guardian consent documents are encrypted. Only the submitting account and authorised administrators can download them.')}</p>
      <h3>{t('Young participants')}</h3>
      <p>{t('Parent or guardian consent is required before submitting any under-18 player’s details and photo.')}</p>
    </div>
  </main>;
}

function EventPage({ page }: { page: string }) {
  const live = useLiveSite(page === 'fixtures' ? 'Fixtures' : page === 'results' ? 'Results' : '');
  if (page === 'fixtures' || page === 'results') return <MatchCentre page={page} live={live} />;
  return <PublicPages page={page} live={live} SportMark={SportMark} Bracket={Bracket} />;
}

function Guide() {
  const { language, setLanguage, t } = useLanguage();
  const page = withoutBase(location.pathname).split('/')[1];
  useEffect(() => {
    if (page !== 'fixtures' && page !== 'results') document.title = t('Jalna Sports Carnival');
  }, [language, page]);
  const registration = ['mobile-app', 'register', 'login', 'dashboard', 'workflow'].includes(page);
  return <>
    <div className="guide-bar frame">
      <a className="guide-logo" href="/">
        <img src={withBase('/landing/mark.png')} width="46" height="46" alt="" />
        <span>{t("Jalna First")}<small>{t("Citizen Forum")}</small></span>
      </a>
      <a className="inline" href={withBase('/')}><ArrowLeft size={18} />{t('Sports Carnival')}</a>
    </div>
    {registration ? <MobileAppPage /> : page === 'privacy' ? <Privacy /> : <EventPage page={page} />}
    <footer className="guide-links"><div className="frame">
      <a href="/">{t('Back to the forum')}</a>
      <a href={withBase('/#sports')}>{t('Sports & fees')}</a>
      <a href="/fixtures/">{t('Fixtures')}</a>
      <a href="/results/">{t('Results')}</a>
      <a href={withBase('/rules/')}>{t('Rules & formats')}</a>
      <a href={withBase('/register/')}>{t('How to register')}</a>
      <a href={withBase('/privacy/')}>{t('Privacy & data')}</a>
      <select aria-label={t('Language')} value={language} onChange={e => {
        const selected = languages.find(item => item.code === e.target.value);
        if (selected) setLanguage(selected.code);
      }}>{languages.map(item => <option key={item.code} value={item.code}>{item.label}</option>)}</select>
    </div></footer>
  </>;
}

export default function App() {
  return <LanguageGate><Guide /></LanguageGate>;
}
