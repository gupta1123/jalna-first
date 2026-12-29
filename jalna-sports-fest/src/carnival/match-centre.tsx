import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Check, MapPin, Search, Trophy } from 'lucide-react';
import { asset, withBase } from './base';
import { useLanguage } from './language';
import { usePublishedDraws, type LiveSite } from './live';
import { matchesFrom, matchList, type Match } from './matches';
import './match-centre.css';

function MatchRow({ match, clock }: { match: Match; clock: Intl.DateTimeFormat }) {
  const { t } = useLanguage();
  const round = match.roundSize === 2 ? 'Final' : match.roundSize === 4 ? 'Semifinals'
    : match.roundSize === 8 ? 'Quarterfinals' : 'Round of {count}';
  return <article className="mc-game">
    <div className="mc-sport">
      <strong>{t(match.sport)}</strong>
      <span>{t(match.category)}</span>
      <span>{t(round, { count: match.roundSize })}</span>
    </div>
    <div className="mc-sides">
      {match.sides.map((side, i) => <div key={i} className={side.won ? 'mc-winner' : ''}>
        <span>{side.name || t('To be decided')}</span>
        {side.won && <small>{match.roundSize === 2 ? <Trophy size={14} /> : <Check size={14} />}
          {t(match.roundSize === 2 ? 'Champion' : 'Winner')}</small>}
      </div>)}
    </div>
    <div className="mc-outcome">
      {match.completed && match.score && <strong>{t(match.score)}</strong>}
      {match.innings && <span className="mc-innings">{match.innings.map(({ runs, wickets, overs }) =>
        [runs + (wickets == null ? '' : '/' + wickets), overs == null ? '' : t('({count} overs)', { count: overs })].filter(Boolean).join(' ')
      ).join(' · ')}</span>}
      {match.time !== null && <time dateTime={new Date(match.time).toISOString()}>{clock.format(match.time)} IST</time>}
      {match.court && <span>{t('Area {number}', { number: match.court })}</span>}
      {!match.completed && !!match.duration && <span>{t('{count} min', { count: match.duration })}</span>}
    </div>
  </article>;
}

function EventDays({ live }: { live: LiveSite }) {
  const { t } = useLanguage();
  if (!live.days.length) return null;
  return <section className="mc-days">
    <h2>{t('Event schedule')}</h2>
    <div className="day-grid">{live.days.map(day => <article key={day.date}>
      <time dateTime={day.date}>{day.weekday} · {day.day} {day.month}</time>
      <h3>{t(day.title)}</h3>
    </article>)}</div>
  </section>;
}

export default function MatchCentre({ page, live }: { page: 'fixtures' | 'results'; live: LiveSite }) {
  const results = page === 'results';
  const { t } = useLanguage();
  const { draws, loading, error, retry } = usePublishedDraws();
  const [sport, setSport] = useState('');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const matches = useMemo(() => matchesFrom(draws), [draws]);
  const list = useMemo(() => matchList(matches, results), [matches, results]);
  const sports = [...new Set(list.map(match => match.sport))].sort();
  const categories = [...new Set(list.filter(match => !sport || match.sport === sport)
    .map(match => match.category).filter(Boolean))].sort();
  const term = query.trim().toLowerCase();
  const groups = new Map<string, Match[]>();
  for (const match of list) {
    if ((sport && sport !== match.sport) || (category && category !== match.category)) continue;
    if (term && !match.sides.some(side => side.name.toLowerCase().includes(term))) continue;
    if (!groups.has(match.day)) groups.set(match.day, []);
    groups.get(match.day)!.push(match);
  }
  const date = new Intl.DateTimeFormat(live.locale, { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' });
  const clock = new Intl.DateTimeFormat(live.locale, { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true });
  const title = t(results ? 'Results' : 'Fixtures');
  const eventName = t(live.name || 'Jalna Sports Carnival');
  const empty = !loading && !error && !list.length;
  const count = (completed: boolean) => matches.filter(match => match.completed === completed).length;

  return <main className="section mc">
    <div className="mc-hero">
      <p className="eyebrow">{eventName}</p>
      <h1 className="page-title">{title}</h1>
      <div className="mc-facts">
        {live.range && <span><CalendarDays size={17} />{live.range}</span>}
        {live.venue && <span><MapPin size={17} />{[live.venueName, live.event.venue.city].filter(Boolean).map(name => t(name)).join(', ')}</span>}
      </div>
      <div className="mc-art" aria-hidden="true">
        <img src={asset(results ? '/landing/dunk.webp' : '/landing/serve.webp')} alt="" />
      </div>
    </div>
    <nav className="mc-tabs" aria-label={t('Match centre')}>
      <a href="/fixtures/" aria-current={!results ? 'page' : undefined}>{t('Fixtures')}{!!matches.length && <small>{count(false)}</small>}</a>
      <a href="/results/" aria-current={results ? 'page' : undefined}>{t('Results')}{!!matches.length && <small>{count(true)}</small>}</a>
      <span>{t('Refreshes every 15 seconds')}</span>
    </nav>
    {loading && <p className="mc-status" role="status">{t('Loading matches…')}</p>}
    {error && <div className="mc-status" role="alert">
      {t(matches.length ? 'Showing previously loaded matches. Updates are unavailable.' : 'Matches are temporarily unavailable.')}
      <button className="text-link" onClick={retry}>{t('Try again')} <ArrowRight size={17} /></button>
    </div>}
    {empty && <>
      <div className="mc-status" role="status">
        <div>
          <h3>{t(results ? 'No results yet.' : matches.length ? 'No upcoming matches.' : 'No fixtures published yet.')}</h3>
          <p>{t(results ? 'Scores and winners will appear here after each match.' : matches.length
            ? 'See the results of completed matches.' : 'Match times, playing areas and opponents will appear here when the draws are published.')}</p>
        </div>
        <a className="text-link" href={results ? '/fixtures/' : matches.length ? '/results/' : withBase('/#sports')}>
          {t(results ? 'View fixtures' : matches.length ? 'View results' : 'Explore sports')} <ArrowRight size={18} />
        </a>
      </div>
      {!matches.length && <EventDays live={live} />}
    </>}
    {!!list.length && <>
      <div className="mc-filters">
        <label><Search size={18} /><input type="search" aria-label={t('Player or team')} placeholder={t('Player or team')}
          value={query} onChange={e => setQuery(e.target.value)} /></label>
        <select aria-label={t('Sport')} value={sport} onChange={e => { setSport(e.target.value); setCategory(''); }}>
          <option value="">{t('All sports')}</option>
          {sport && !sports.includes(sport) && <option value={sport}>{t(sport)}</option>}
          {sports.map(name => <option key={name} value={name}>{t(name)}</option>)}
        </select>
        <select aria-label={t('Category')} value={category} onChange={e => setCategory(e.target.value)}>
          <option value="">{t('All categories')}</option>
          {category && !categories.includes(category) && <option value={category}>{t(category)}</option>}
          {categories.map(name => <option key={name} value={name}>{t(name)}</option>)}
        </select>
        {(sport || category || query) && <button onClick={() => { setSport(''); setCategory(''); setQuery(''); }}>{t('Clear filters')}</button>}
      </div>
      {!groups.size && <p role="status">{t('No matches found.')}</p>}
      {[...groups].map(([day, games]) => <section key={day} className="mc-group">
        <h2>{day ? date.format(games[0].time!) : t(results ? 'Date unavailable' : 'Time pending')}</h2>
        {games.map(match => <MatchRow key={match.key} match={match} clock={clock} />)}
      </section>)}
      <a className="text-link mc-draw" href={withBase('/schedule/')}>{t('View full draws')} <ArrowRight size={18} /></a>
    </>}
  </main>;
}
