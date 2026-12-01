'use client';

import { useEffect, useMemo, useState } from 'react';
import { applyLiveSports } from './data';
import { languages, useLanguage } from './language';

/**
 * Live Sports Fest data for the public website. It comes from the backend's open `/public/*` endpoints: read-only,
 * no sign-in, public information only. If the backend cannot be reached the site keeps showing its bundled copy.
 */
const PUBLIC_API = String((import.meta.env as any).VITE_PUBLIC_API_URL || import.meta.env.VITE_API_BASE_URL || 'https://jalnafirst-d1c348495722.herokuapp.com').replace(/\/$/, '');
const TTL_MS = 30_000;

export async function getPublic(path: string): Promise<any> {
  // No cookies and no Authorization header: these endpoints are open to everyone.
  const response = await fetch(`${PUBLIC_API}/api/carnival/v1/public/${path}`, { credentials: 'omit', headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`The carnival information is not available right now (${response.status}).`);
  return response.json();
}

let cached: any = null;
let cachedAt = 0;
let pending: Promise<any> | null = null;

function loadSite(): Promise<any> {
  if (cached && Date.now() - cachedAt < TTL_MS) return Promise.resolve(cached);
  if (!pending) {
    pending = getPublic("site").then((site: any) => {
      applyLiveSports(site.sports);
      cached = site; cachedAt = Date.now();
      return site;
    }).finally(() => { pending = null; });
  }
  return pending;
}

const DAY = 24 * 60 * 60 * 1000;
const noon = (isoDate: string) => new Date(`${isoDate}T12:00:00+05:30`);

function describe(site: any, locale: string) {
  const fmt = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: 'Asia/Kolkata', ...options });
  const event = site?.event;
  const start = event?.dates?.start ? noon(event.dates.start) : null;
  const end = event?.dates?.end ? noon(event.dates.end) : start;
  const range = (a: Date, b: Date, options: Intl.DateTimeFormatOptions) => {
    const f: any = fmt(options);
    return typeof f.formatRange === 'function' ? f.formatRange(a, b) : `${f.format(a)} – ${f.format(b)}`;
  };
  const opens = event?.registration?.opensAt ? new Date(event.registration.opensAt) : null;
  const closes = event?.registration?.closesAt ? new Date(event.registration.closesAt) : null;
  const days: { day: string; weekday: string; month: string }[] = [];
  if (start && end) for (let t = start.getTime(); t <= end.getTime() && days.length < 7; t += DAY) {
    const date = new Date(t);
    days.push({ day: fmt({ day: '2-digit' }).format(date), weekday: fmt({ weekday: 'long' }).format(date), month: fmt({ month: 'long' }).format(date) });
  }
  const dateOnly = (date: Date | null) => (date ? fmt({ day: 'numeric', month: 'long' }).format(date) : '');
  const stage = event?.stage as string | undefined;
  const banner: [string, Record<string, string>] | null = !stage ? null
    : stage === 'registration_not_started' ? ['Registration opens on {date}.', { date: dateOnly(opens) }]
      : stage === 'registration_open' ? ['Registration is open until {date}.', { date: dateOnly(closes) }]
        : stage === 'registration_closed' ? ['Registration has closed. See you on {date}.', { date: start ? dateOnly(start) : '' }]
          : stage === 'event_running' ? ['The Carnival is on. Follow every match.', {}]
            : stage === 'event_over' ? ['The Carnival is over. Thank you to everyone who took part.', {}]
              : ['Season 1 has ended. See you next season.', {}];
  const fees: Record<string, number | null> = {};
  for (const sport of site?.sports || []) for (const category of sport.categories || []) if (category.event) fees[category.event] = category.feePending || typeof category.fee !== 'number' ? null : category.fee; // null: to be announced
  return {
    ready: Boolean(event),
    event,
    stage,
    banner,
    fees,
    venue: event?.venue ? [event.venue.name, event.venue.city].filter(Boolean).join(', ') : 'Krida Sankul, Jalna',
    range: start && end ? range(start, end, { day: 'numeric', month: 'long', year: 'numeric' }) : '8–10 January 2027',
    rangeShort: start && end ? range(start, end, { day: 'numeric', month: 'long' }) : '8–10 January',
    weekspan: start && end ? `${fmt({ weekday: 'long' }).format(start)} – ${fmt({ weekday: 'long' }).format(end)} · ${fmt({ year: 'numeric' }).format(start)}` : 'Friday to Sunday · 2027',
    regRange: opens && closes ? range(opens, closes, { day: 'numeric', month: 'long', year: 'numeric' }) : '10–25 December 2026',
    days,
  };
}

export function useLiveSite() {
  const { language } = useLanguage();
  const locale = languages.find(item => item.code === language)?.locale || 'en-IN';
  const [site, setSite] = useState<any>(cached);
  useEffect(() => {
    let alive = true;
    const load = () => loadSite().then(next => { if (alive) setSite(next); }).catch(() => { /* keep what is on screen */ });
    load();
    const timer = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  return useMemo(() => describe(site, locale), [site, locale]);
}
