'use client';

import Link from './site-link';
import { ArrowUpRight, CalendarDays, MapPin, Smartphone } from 'lucide-react';
import { useLanguage } from './language';
import { useLiveSite } from './live';

// The My Jalna app listings (the same links the jalnafirst.in home page uses).
const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.nyx123.jalnafirst';
const APP_STORE_URL = 'https://apps.apple.com/in/app/my-jalna/id6757333459';

export default function MobileAppPage() {
  const { t: tr } = useLanguage();
  const live = useLiveSite();

  return (
    <main className="section narrow">
      <p className="eyebrow"><Smartphone size={15} />{tr('REGISTRATION IS IN THE APP')}</p>
      <h1 className="page-title">{tr('Ready to play?')}<br /><em>{tr('Use MyJalna mobile.')}</em></h1>
      <p className="intro">{tr('This website is for event information, sports, rules, fixtures and results.')}</p>
      {live.event?.registration?.channel && <p>{tr(live.event.registration.channel)}</p>}
      <div className="panel">
        <h3>{tr('How to register')}</h3>
        {(live.event?.registrationSteps||[]).map((step: {title: string; summary: string},index: number) => <p key={index}><b>{tr(step.title)}</b><br />{tr(step.summary)}</p>)}
        <div className="store-links">
          <a className="btn" href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer">{tr('Get it on Google Play')} <ArrowUpRight size={18} /></a>
          <a className="btn" href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">{tr('Download on the App Store')} <ArrowUpRight size={18} /></a>
        </div>
      </div>
      {live.ready && <div className="info-strip">
        <CalendarDays />
        <div><b>{live.range}</b><p>{live.weekspan}</p></div>
        <MapPin />
        <div><b>{tr(live.venue)}</b><p>{tr('Fixtures and results will be published on this website.')}</p></div>
      </div>}
      <Link className="text-link" href="/sports">{tr('Explore sports and entry fees')} <ArrowUpRight size={17} /></Link>
    </main>
  );
}
