'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, CalendarDays, MapPin, Trophy, Users } from 'lucide-react';
import Link from './site-link';
import { asset } from './base';
import { DAY_COPY, FALLBACK_DAYS, isYouth, sports } from './data';
import { useLanguage } from './language';
import { useLiveSite } from './live';
import { SportMark } from './sport-mark';
import './home.css';

type Money = (amount: number | null) => string;

/** Time left until the first day starts (9 AM in Jalna). Updates every 30 seconds. */
function useCountdown(startDate: string) {
  const target = new Date(`${startDate}T09:00:00+05:30`).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, target - now);
  return {
    done: Number.isNaN(target) || left === 0,
    days: Math.floor(left / 86_400_000),
    hours: Math.floor(left / 3_600_000) % 24,
    minutes: Math.floor(left / 60_000) % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

export default function CarnivalHome({ money }: { money: Money }) {
  const { t: tr } = useLanguage();
  const live = useLiveSite();
  const countdown = useCountdown(live.event?.dates?.start || '2027-01-08');
  const days = live.days.length
    ? live.days.map((x, i) => [x.day, x.weekday.toUpperCase(), ...DAY_COPY[Math.min(i, 2)], x.month.toUpperCase()])
    : FALLBACK_DAYS;
  const showCountdown = !countdown.done && !['event_running', 'event_over', 'archived'].includes(live.stage || '');
  const ticker = [tr('8 SPORTS'), tr('ONE CITY, ONE SPIRIT'), tr('UNDER-14 & UNDER-17 CATEGORIES'), live.rangeShort.toUpperCase(), tr('LET TALENT RISE')];

  return <div className="jh">
    {/* ───── Hero ───── */}
    <section className="jh-hero">
      <div className="jh-hero-bg" aria-hidden="true"><img src={asset('/court.jpg')} alt="" /></div>
      <div className="jh-hero-grid">
        <div className="jh-hero-copy">
          <p className="jh-kicker"><span className="jh-pulse" />{tr('THE CITY IS READY. ARE YOU?')}</p>
          <h1 className="jh-title">{tr('Let Jalna ')}<em>{tr('play.')}</em></h1>
          <p className="jh-sub">{tr('Jalna Sports Carnival ')}<span>{tr('Season 1')}</span></p>
          <p className="jh-desc">{tr('One city. Eight sports. A stage for every champion.')} {tr('Come for the competition. Stay for the spirit.')}</p>
          <div className="jh-actions">
            <Link href="/sports" className="jh-btn jh-btn-bright">{tr('Find your game')} <ArrowUpRight size={19} /></Link>
            <Link href="/workflow" className="jh-btn jh-btn-ghost">{tr('How registration works')} <ArrowRight size={17} /></Link>
          </div>
        </div>

        <aside className="jh-hero-card">
          {showCountdown ? <>
            <p className="jh-card-label">{tr('Kick-off in')}</p>
            <div className="jh-count" role="timer" aria-live="off">
              <span><strong>{pad(countdown.days)}</strong>{tr('days')}</span>
              <span><strong>{pad(countdown.hours)}</strong>{tr('hrs')}</span>
              <span><strong>{pad(countdown.minutes)}</strong>{tr('min')}</span>
            </div>
          </> : <p className="jh-card-live"><span className="jh-pulse" />{tr('The Carnival is on. Follow every match.')}</p>}
          <dl className="jh-facts">
            <div><dt><CalendarDays size={16} />{live.rangeShort}</dt><dd>{live.weekspan}</dd></div>
            <div><dt><MapPin size={16} />{tr('Krida Sankul')}</dt><dd>{tr('Jalna, Maharashtra')}</dd></div>
          </dl>
          <span className="jh-seal" lang="mr">कारण जालना पहिलं!</span>
        </aside>
      </div>
      <div className="jh-hero-numbers">
        <span><strong>{pad(sports.length)}</strong>{tr('Sports to discover')}</span>
        <span><strong>{pad(days.length)}</strong>{tr('Days of possibility')}</span>
        <span><strong>01</strong>{tr('City. Shared dream.')}</span>
      </div>
    </section>

    {/* ───── Ticker ───── */}
    <div className="jh-ticker">
      <div className="jh-ticker-track">
        {[0, 1].map(copy => <div className="jh-ticker-row" key={copy} aria-hidden={copy === 1 || undefined}>
          {ticker.map(item => <span key={item}>{item}<i>✳</i></span>)}
        </div>)}
      </div>
    </div>

    {/* ───── Sports ───── */}
    <section className="jh-section">
      <div className="jh-head">
        <div><p className="jh-eyebrow">{tr('01 / FIND YOUR GAME')}</p><h2>{tr('A sport for ')}<em>{tr('your spirit.')}</em></h2></div>
        <Link className="jh-link" href="/sports">{tr('All sports & entry fees')} <ArrowUpRight size={18} /></Link>
      </div>
      <div className="jh-sports">
        {sports.map((s, i) => {
          const youthOnly = s.categories.every(isYouth);
          const topPrize = s.prize.split('/')[0]?.trim();
          return <Link href={'/sports?sport=' + encodeURIComponent(s.name)} key={s.name} className="jh-sport">
            <div className="jh-sport-top"><span>{pad(i + 1)}</span><ArrowUpRight size={20} /></div>
            <SportMark sport={s.name} large />
            <h3>{tr(s.name)}</h3>
            <p className="jh-sport-desc">{tr(s.desc)}</p>
            <div className="jh-sport-meta">
              <span>{s.categories.length}{tr(s.categories.length === 1 ? ' category ' : ' categories ')}</span>
              <span>{youthOnly ? tr('Free') : money(s.fee)}</span>
              {topPrize && <span className="jh-prize"><Trophy size={13} />₹{topPrize}</span>}
            </div>
          </Link>;
        })}
      </div>
    </section>

    {/* ───── Three days ───── */}
    <section className="jh-days">
      <div className="jh-section">
        <div className="jh-head">
          <div><p className="jh-eyebrow">{live.range.toUpperCase()}</p><h2>{tr('Three days. ')}<em>{tr('One stage.')}</em></h2></div>
          <Link className="jh-link" href="/schedule">{tr('Fixtures & results')} <ArrowUpRight size={18} /></Link>
        </div>
        <ol className="jh-day-list">
          {days.map(([d, day, title, desc, month]) => <li key={d}>
            <span className="jh-day-num">{tr(d)}</span>
            <div><p className="jh-eyebrow">{tr(day)} / {tr(month)}</p><h3>{tr(title)}</h3><p>{tr(desc)}</p></div>
          </li>)}
        </ol>
      </div>
    </section>

    {/* ───── Mission + youth ───── */}
    <section className="jh-section jh-mission">
      <div>
        <p className="jh-eyebrow">{tr('02 / MORE THAN A CARNIVAL')}</p>
        <h2>{tr('From a local ground')}<br />{tr('to a ')}<em>{tr('bigger dream.')}</em></h2>
        <Link href="/about" className="jh-link">{tr('Meet the movement')} <ArrowUpRight size={18} /></Link>
      </div>
      <div>
        <p className="jh-big">{tr('We’re bringing Jalna together through sport. To discover young talent, bring life to Krida Sankul, and make an active lifestyle a habit for our city.')}</p>
        <Link href="/sports" className="jh-youth">
          <Users size={30} />
          <div><h3>{tr('Young talent. Unlimited possibility.')}</h3><p>{tr('Under-14 and Under-17 categories for boys and girls, with prizes in every division.')}</p></div>
          <ArrowUpRight size={22} />
        </Link>
      </div>
    </section>

    {/* ───── Road to the carnival ───── */}
    <section className="jh-section">
      <div className="jh-head">
        <div><p className="jh-eyebrow">{tr('03 / YOUR ROAD TO THE CARNIVAL')}</p><h2>{tr('Pick. Register. ')}<em>{tr('Play.')}</em></h2></div>
        <p className="jh-muted">{tr('Registrations: {range}', { range: live.regRange })}</p>
      </div>
      <ol className="jh-steps">
        {[['Choose a sport', 'Browse categories and fees on this site.'], ['Register in MyJalna', 'Sign in with your MyJalna account and submit the roster in the mobile app.'], ['Follow the fixtures', 'Return here for published fixtures and results.']].map(([t, d], i) =>
          <li key={t}><span className="jh-step-num">{pad(i + 1)}</span><h3>{tr(t)}</h3><p>{tr(d)}</p></li>)}
      </ol>
    </section>

    {/* ───── Closing ───── */}
    <section className="jh-closing">
      <p className="jh-eyebrow">{tr('YOUR CITY IS CALLING.')}</p>
      <h2>{tr('Bring your ')}<em>{tr('game.')}</em></h2>
      <Link href="/register" className="jh-btn jh-btn-bright">{tr('Register for Season 1')} <ArrowUpRight size={20} /></Link>
    </section>
  </div>;
}
