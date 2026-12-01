import { useEffect, useState, type ComponentType } from 'react';
import { ArrowUpRight, ArrowRight, CalendarDays, MapPin, Plus, Search, ShieldCheck } from 'lucide-react';
import Link from './site-link';
import { asset } from './base';
import { useLanguage } from './language';
import { getPublic, type LiveSite } from './live';
import { formatAmount, rosterLabel, type Category } from './public-data';
import './public-pages.css';

type Props = { page: string; live: LiveSite; SportMark: ComponentType<any>; Bracket: ComponentType<any> };
const asList = (value: unknown): any[] => Array.isArray(value) ? value : [];

function EventFacts({ live }: { live: LiveSite }) {
  const { t: tr } = useLanguage();
  return <div className="info-strip">
    {live.range && <><CalendarDays /><div><b>{live.range}</b><p>{live.weekspan}</p></div></>}
    {live.venue && <><MapPin /><div><b>{tr(live.venue)}</b><p>{tr(live.venueLocation)}</p></div></>}
  </div>;
}

function CategoryFacts({ category, locale }: { category: Category; locale: string }) {
  const { t: tr } = useLanguage();
  const roster = rosterLabel(category);
  const fee = formatAmount(category.fee, category.feeCurrency, locale);
  return <dl className="public-facts">
    {roster && <div><dt>{tr('Players per entry')}</dt><dd>{roster}</dd></div>}
    {category.entryType && <div><dt>{tr('Entry type')}</dt><dd className="public-capitalize">{tr(category.entryType)}</dd></div>}
    {category.format && <div><dt>{tr('Tournament format')}</dt><dd className="public-capitalize">{tr(category.format.replaceAll('_', ' '))}</dd></div>}
    <div><dt>{tr('Entry fee')}</dt><dd>{fee || tr('Fee to be announced')}{fee && category.feeUnit && <small> / {tr(category.feeUnit)}</small>}</dd></div>
    {category.prizes.length > 0 && <div><dt>{tr('Prizes')}</dt><dd>{category.prizes.map(value => formatAmount(value, category.feeCurrency, locale)).join(' / ')}</dd></div>}
    {category.ageReferenceDate && !Number.isNaN(new Date(`${category.ageReferenceDate}T12:00:00Z`).getTime()) && <div><dt>{tr('Age reference date')}</dt><dd>{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${category.ageReferenceDate}T12:00:00Z`))}</dd></div>}
  </dl>;
}

function SportsCatalog({ live, SportMark }: Pick<Props, 'live' | 'SportMark'>) {
  const { t: tr } = useLanguage();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All sports');
  const shown = live.sports.filter(sport =>
    [sport.name, tr(sport.name)].some(name => name.toLowerCase().includes(search.trim().toLowerCase())) &&
    (filter === 'All sports' || filter === 'Team sports' && sport.entryType === 'team' ||
      filter === 'Individual & pairs' && ['individual', 'pair', 'individual_or_pair'].includes(sport.entryType) ||
      filter === 'Youth categories' && sport.categoryDetails.some(category => category.maxAge !== null)));
  return <main className="section">
    <p className="eyebrow">{tr('FIND YOUR GAME')}</p>
    <h1 className="page-title">{tr('{count} sports.', { count: live.sports.length })}<br /><em>{tr('Your moment.')}</em></h1>
    <div className="catalog-head"><p>{tr('Entry fees and prizes are shown below.')}</p><div className="search"><Search size={18} /><input aria-label={tr('Search sports')} placeholder={tr('Find a sport…')} value={search} onChange={event => setSearch(event.target.value)} /></div></div>
    <div className="chips">{['All sports', 'Team sports', 'Individual & pairs', 'Youth categories'].map(label => <button key={label} className={filter === label ? 'selected' : ''} onClick={() => setFilter(label)}>{tr(label)}</button>)}</div>
    <div className="catalog">{shown.map(sport => <article className="sport-card" key={sport.name}>
      <div className="sport-card-heading"><SportMark sport={sport.name} />{sport.entryType && <span className="badge">{sport.entryType === 'team' ? tr('Team') : tr('Individual / pairs')}</span>}</div>
      <h3>{tr(sport.name)}</h3>{sport.desc && <p>{tr(sport.desc)}</p>}
      <div className="public-category-list">{sport.categoryDetails.map(category => <div key={category.event}>
        <b>{tr(category.name)}</b>
        <span>{formatAmount(category.fee, category.feeCurrency, live.locale) || tr('Fee to be announced')}{category.fee !== null && category.feeUnit && <small> / {tr(category.feeUnit)}</small>}</span>
        {category.prizes.length > 0 && <small className="public-category-prizes">{tr('Prizes')}: {category.prizes.map(value => formatAmount(value, category.feeCurrency, live.locale)).join(' / ')}</small>}
        {category.registrationOpen !== null && <small>{tr(category.registrationOpen ? 'Registration open' : 'Not accepting entries')}</small>}
      </div>)}</div>
      <div className="card-bottom"><span>{tr('{count} categories', { count: sport.categoryDetails.length })}</span><Link className="round-link" aria-label={tr('Register for {sport}', { sport: tr(sport.name) })} href={`/register?sport=${encodeURIComponent(sport.name)}`}><ArrowUpRight size={20} /></Link></div>
    </article>)}</div>
    {!shown.length && <p role="status">{tr('No sports match this selection.')}</p>}
  </main>;
}

function Rules({ live, SportMark }: Pick<Props, 'live' | 'SportMark'>) {
  const { t: tr } = useLanguage();
  const generalRules = asList(live.event?.generalRules).filter(rule => typeof rule === 'string' && rule.trim());
  return <main className="section narrow">
    <p className="eyebrow">{tr('PLAY FAIR. PLAY TOGETHER.')}</p><h1 className="page-title">{tr('The game plan.')}<br /><em>{tr('The ground rules.')}</em></h1>
    <div className="panel"><h3>{tr('General registration guidelines')}</h3>
      {live.regRange && <p>{tr('Registration: {range}.', { range: live.regRange })}</p>}
      {generalRules.length ? <ul>{generalRules.map(rule => <li key={rule}>{tr(rule)}</li>)}</ul> : <p>{tr('General rules have not been published yet.')}</p>}
    </div>
    {live.sports.map(sport => <details key={sport.name}>
      <summary><SportMark sport={sport.name} /><span>{tr(sport.name)}</span><Plus size={19} /></summary>
      <div className="rules-content">
        {sport.desc && <p>{tr(sport.desc)}</p>}
        {/* Temporarily hidden; keep the backend-driven match formats for later.
        {sport.format.length > 0 && <><h4>{tr('Match formats')}</h4><ul className="public-formats">{sport.format.map((format, index) => <li key={`${index}-${format}`}>{tr(format)}</li>)}</ul></>}
        */}
        {sport.categoryDetails.map(category => <section className="published-rule" key={category.event}>
          <h4>{tr(category.name)}</h4>
          {category.approved !== null && <span className="badge">{tr(category.approved ? 'Approved' : 'Draft / needs approval')}</span>}
          <CategoryFacts category={category} locale={live.locale} />
          {category.description && <p>{tr(category.description)}</p>}
          {category.rulesText ? <p className="public-rule-text">{tr(category.rulesText)}</p> : <p className="muted">{tr('Detailed rules have not been published for this category yet.')}</p>}
        </section>)}
      </div>
    </details>)}
  </main>;
}

function Schedule({ live, Bracket }: Pick<Props, 'live' | 'Bracket'>) {
  const { t: tr } = useLanguage();
  const [filter, setFilter] = useState('');
  const [state, setState] = useState<{ draws: any[]; loading: boolean; error: boolean }>({ draws: [], loading: true, error: false });
  useEffect(() => {
    let alive = true;
    const load = () => getPublic('draws').then(payload => {
      if (!Array.isArray(payload.draws)) throw new Error('Missing draws');
      if (alive) setState({ draws: payload.draws, loading: false, error: false });
    }).catch(() => { if (alive) setState(current => ({ ...current, loading: false, error: true })); });
    load();
    const timer = setInterval(load, 15_000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  const shown = state.draws.filter(draw => !filter || draw.event?.startsWith(`${filter}|`));
  return <main className="section">
    <p className="eyebrow">{tr('FOLLOW THE ACTION')}</p><h1 className="page-title">{tr('Every match.')}<br /><em>{tr('Every moment.')}</em></h1>
    <EventFacts live={live} />
    {live.days.length > 0 && <div className="day-grid">{live.days.map(day => <article key={day.date}><span className="eyebrow">{day.weekday} / {day.month}</span><strong>{day.day}</strong><h3>{tr(day.title)}</h3><p>{tr(day.summary)}</p></article>)}</div>}
    <div className="section-heading"><h2>{tr('Published draws.')}</h2><select aria-label={tr('Filter fixtures by sport')} value={filter} onChange={event => setFilter(event.target.value)}><option value="">{tr('All sports')}</option>{live.sports.map(sport => <option key={sport.name}>{sport.name}</option>)}</select></div>
    {state.loading ? <p role="status">{tr('Loading fixtures…')}</p> : state.error ? <p role="alert">{tr('Fixtures are temporarily unavailable. Please try again shortly.')}</p> : !shown.length ? <p>{tr('No draws are published for this selection yet.')}</p> : shown.map(draw => <div className="panel" key={draw.event}><h3>{draw.event.split('|').map((part: string) => tr(part)).join(' · ')}</h3>{draw.champion && <p>{tr('Champion')}: {draw.champion}</p>}<Bracket draw={draw} /></div>)}
  </main>;
}

export default function PublicPages({ page, live, SportMark, Bracket }: Props) {
  const { t: tr } = useLanguage();
  if (!live.ready) return <main className="section narrow public-loading" aria-busy={live.loading}>
    <h1 className="page-title">{tr('Event information')}</h1>
    <p role={live.error ? 'alert' : 'status'}>{tr(live.error || 'Loading event information…')}</p>
    {live.error && <button className="btn" onClick={() => live.reload()}>{tr('Try again')}</button>}
  </main>;
  const event = live.event;
  const purpose = asList(event.purpose).filter(value => typeof value === 'string' && value.trim());
  const steps = asList(event.registrationSteps);
  if (page === 'sports') return <SportsCatalog live={live} SportMark={SportMark} />;
  if (page === 'rules') return <Rules live={live} SportMark={SportMark} />;
  if (page === 'schedule') return <Schedule live={live} Bracket={Bracket} />;
  if (page === 'workflow') return <main className="section narrow">
    <p className="eyebrow">{tr('BEFORE YOU BEGIN')}</p><h1 className="page-title">{tr('How to register')}</h1>
    {event.registration?.channel && <p className="intro">{tr(event.registration.channel)}</p>}
    {live.regRange && <p>{tr('Registration: {range}.', { range: live.regRange })}</p>}
    {steps.length ? <div className="steps-grid vertical">{steps.map((step, index) => <div key={index}><span className="step-number">{String(index + 1).padStart(2, '0')}</span><h3>{tr(step.title || '')}</h3><p>{tr(step.summary || '')}</p></div>)}</div> : <p>{tr('Registration instructions have not been published yet.')}</p>}
    <Link href="/register" className="btn">{tr('Registration in app')}<ArrowUpRight size={18} /></Link>
  </main>;
  if (page === 'about') return <main className="section">
    <p className="eyebrow">{tr('THE CARNIVAL / OUR PURPOSE')}</p><h1 className="page-title">{tr(live.name)}</h1>
    {event.overview && <p className="intro">{tr(event.overview)}</p>}
    {purpose.length > 0 && <div className="three-cards">{purpose.map((copy, index) => <article className="panel" key={index}><span className="eyebrow">{String(index + 1).padStart(2, '0')}</span><p>{tr(copy)}</p></article>)}</div>}
    <EventFacts live={live} />
    <Link href="/register" className="btn">{tr('Registration in app')}<ArrowUpRight size={18} /></Link>
  </main>;
  if (page !== 'home') return <main className="section"><h1>{tr('This page is off the court.')}</h1><Link href="/">{tr('Return home')}</Link></main>;
  const headline = event.homepage?.headline || live.name;
  const split = headline.lastIndexOf(' ');
  return <>
    {live.error && <div className="note" role="status"><p>{tr('Showing the last loaded event information.')} <button className="text-link" onClick={() => live.reload()}>{tr('Try again')}</button></p></div>}
    <section className="hero"><div className="hero-copy">
      {event.homepage?.eyebrow && <p className="eyebrow"><span className="dot" />{tr(event.homepage.eyebrow)}</p>}
      <h1 className="public-headline">{split > 0 ? <>{tr(headline.slice(0, split))}<em>{tr(headline.slice(split + 1))}</em></> : tr(headline)}</h1>
      <p className="hero-sub">{tr(live.name)}{live.season && <span>{tr(live.season)}</span>}</p>
      {event.overview && <p className="hero-desc">{tr(event.overview)}</p>}
      <div className="hero-buttons"><Link href="/sports" className="btn">{tr('Find your game')}<ArrowUpRight size={19} /></Link><Link href="/sports" className="text-link">{tr('Explore the sports')}<ArrowRight size={17} /></Link></div>
      <div className="hero-detail">{live.rangeShort && <span><CalendarDays size={19} /><b>{live.rangeShort}</b><small>{live.weekspan}</small></span>}{live.venueName && <span><MapPin size={19} /><b>{tr(live.venueName)}</b><small>{tr(live.venueLocation)}</small></span>}</div>
    </div><div className="hero-visual"><img src={asset('/court.jpg')} alt={tr('Basketball court and hoop')} /><div className="image-shade" />{live.season && <div className="season-seal"><strong>{tr(live.season)}</strong></div>}{event.homepage?.slogan && <div className="visual-note"><span>{tr(event.homepage.slogan)}</span><ArrowUpRight size={28} /></div>}</div></section>
    {asList(event.homepage?.highlights).length > 0 && <div className="ticker">{event.homepage.highlights.map((highlight: string) => <span key={highlight}>{tr(highlight)}</span>)}</div>}
    <section className="section"><div className="section-heading"><div><p className="eyebrow">{tr('FIND YOUR GAME')}</p><h2>{tr('A sport for your spirit.')}</h2></div><Link className="text-link" href="/sports">{tr('All sports & entry fees')}<ArrowUpRight size={18} /></Link></div><div className="sport-grid">{live.sports.map((sport, index) => <Link key={sport.name} className="sport-tile" href={`/sports?sport=${encodeURIComponent(sport.name)}`}><div className="tile-top"><span>{String(index + 1).padStart(2, '0')}</span><ArrowUpRight size={20} /></div><SportMark sport={sport.name} large /><h3>{tr(sport.name)}</h3><p>{tr('{count} categories', { count: sport.categoryDetails.length })}</p></Link>)}</div></section>
    {purpose.length > 0 && <section className="mission section"><div><p className="eyebrow">{tr('THE CARNIVAL / OUR PURPOSE')}</p><h2>{tr('Our purpose')}</h2><Link href="/about" className="text-link">{tr('Meet the movement')}<ArrowUpRight size={18} /></Link></div><div>{purpose.map(copy => <p key={copy}>{tr(copy)}</p>)}<div className="mission-stats"><span><strong>{live.sports.length}</strong>{tr('Sports to discover')}</span>{live.dayCount !== null && <span><strong>{live.dayCount}</strong>{tr('Days of possibility')}</span>}</div></div></section>}
    {steps.length > 0 && <section className="section"><div className="section-heading"><h2>{tr('How to register')}</h2>{live.regRange && <p>{tr('Registrations: {range}', { range: live.regRange })}</p>}</div><div className="steps-grid">{steps.map((step, index) => <div key={index}><span className="step-number">{String(index + 1).padStart(2, '0')}</span><h3>{tr(step.title || '')}</h3><p>{tr(step.summary || '')}</p></div>)}</div></section>}
  </>;
}
