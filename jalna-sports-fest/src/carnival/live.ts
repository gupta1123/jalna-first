'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { publishedDraws, type PublishedDraw } from './matches';
import { applyLiveSports } from './data';
import { languages, useLanguage } from './language';
import type { Sport } from './public-data';

const PUBLIC_API = String(import.meta.env.VITE_PUBLIC_API_URL || 'https://jalnafirst-d1c348495722.herokuapp.com').replace(/\/$/, '');
const TTL_MS = 30_000;
type Site = { event: any; sports: Sport[] };
let cached: Site | null = null;
let cachedAt = 0;
let pending: Promise<Site> | null = null;

export async function getPublic(path: string): Promise<any> {
  const response = await fetch(`${PUBLIC_API}/api/carnival/v1/public/${path}`, {
    credentials: 'omit', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error('Event information is temporarily unavailable. Please try again.');
  return response.json();
}

function loadSite(force = false): Promise<Site> {
  if (!force && cached && Date.now() - cachedAt < TTL_MS) return Promise.resolve(cached);
  if (!pending) {
    pending = getPublic('site').then(payload => {
      if (!payload?.event || !Array.isArray(payload.sports)) throw new Error('Event information is temporarily unavailable. Please try again.');
      cached = { event: payload.event, sports: applyLiveSports(payload.sports) };
      cachedAt = Date.now();
      return cached;
    }).finally(() => { pending = null; });
  }
  return pending;
}

const dateValue = (value: unknown) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
};

function describe(site: Site | null, locale: string) {
  const event = site?.event;
  const start = dateValue(event?.dates?.start), end = dateValue(event?.dates?.end) ?? start;
  const timezone = event?.dates?.timezone || 'Asia/Kolkata';
  const fmt = (date: Date, options: Intl.DateTimeFormatOptions, zone = 'UTC') =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).format(date);
  const range = (a: Date | null, b: Date | null, options: Intl.DateTimeFormatOptions, zone = 'UTC') => {
    if (!a || !b || Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || a > b) return '';
    return new Intl.DateTimeFormat(locale, { ...options, timeZone: zone }).formatRange(a, b);
  };
  const opens = event?.registration?.opensAt ? new Date(event.registration.opensAt) : null;
  const closes = event?.registration?.closesAt ? new Date(event.registration.closesAt) : null;
  const outline: { date: string; title?: string; summary?: string }[] = Array.isArray(event?.scheduleOutline) ? event.scheduleOutline : [];
  const days = outline.flatMap(item => {
    const date = dateValue(item.date);
    return date ? [{ date: item.date, day: fmt(date, { day: '2-digit' }), weekday: fmt(date, { weekday: 'long' }), month: fmt(date, { month: 'long' }), title: item.title || '', summary: item.summary || '' }] : [];
  });
  const stage = typeof event?.stage === 'string' ? event.stage : '';
  let banner: [string, Record<string, string>] | null = null;
  const openDate = opens && !Number.isNaN(opens.getTime()) ? fmt(opens, { day: 'numeric', month: 'long' }, timezone) : '';
  const closeDate = closes && !Number.isNaN(closes.getTime()) ? fmt(closes, { day: 'numeric', month: 'long' }, timezone) : '';
  if (event?.stageMessage) banner = [event.stageMessage, {}];
  else if (stage === 'registration_not_started' && openDate) banner = ['Registration opens on {date}.', { date: openDate }];
  else if (stage === 'registration_open' && closeDate) banner = ['Registration is open until {date}.', { date: closeDate }];
  else if (stage === 'registration_closed' && start) banner = ['Registration has closed. See you on {date}.', { date: fmt(start, { day: 'numeric', month: 'long' }) }];
  else if (stage === 'event_running') banner = ['The Carnival is on. Follow every match.', {}];
  else if (stage === 'event_over') banner = ['The Carnival is over. Thank you to everyone who took part.', {}];
  else if (stage === 'archived') banner = ['This event has ended.', {}];
  const sports = site?.sports ?? [];
  return {
    ready: Boolean(site), event, sports, locale, stage, banner, days,
    name: event?.publicName || event?.title || '',
    season: event?.season || '',
    venueName: event?.venue?.name || '',
    venueLocation: [event?.venue?.city, event?.venue?.state].filter(Boolean).join(', '),
    venue: [event?.venue?.name, event?.venue?.city].filter(Boolean).join(', '),
    range: range(start, end, { day: 'numeric', month: 'long', year: 'numeric' }),
    rangeShort: range(start, end, { day: 'numeric', month: 'long' }),
    weekspan: start && end ? `${fmt(start, { weekday: 'long' })} – ${fmt(end, { weekday: 'long' })} · ${fmt(start, { year: 'numeric' })}` : '',
    regRange: range(opens, closes, { day: 'numeric', month: 'long', year: 'numeric' }, timezone),
    year: start ? fmt(start, { year: 'numeric' }) : '',
    dayCount: start && end && end >= start ? Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1 : null,
    ageReferenceDate: dateValue(event?.ageReferenceDate) ? fmt(dateValue(event.ageReferenceDate)!, { day: 'numeric', month: 'long', year: 'numeric' }) : '',
    fees: Object.fromEntries(sports.flatMap(sport => sport.categoryDetails.map(category => [category.event, category.fee]))),
  };
}

export function useLiveSite(pageTitle = '') {
  const { language, t } = useLanguage();
  const locale = languages.find(item => item.code === language)?.locale || 'en-IN';
  const [state, setState] = useState({ site: cached, loading: !cached, error: '' });
  const reload = useCallback(() => {
    setState(current => ({ ...current, loading: true, error: '' }));
    return loadSite(true).then(site => setState({ site, loading: false, error: '' }))
      .catch(() => setState(current => ({ ...current, loading: false, error: 'Event information is temporarily unavailable. Please try again.' })));
  }, []);
  useEffect(() => {
    let alive = true;
    const load = () => loadSite().then(site => { if (alive) setState({ site, loading: false, error: '' }); })
      .catch(() => { if (alive) setState(current => ({ ...current, loading: false, error: 'Event information is temporarily unavailable. Please try again.' })); });
    load();
    const timer = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  const description = useMemo(() => describe(state.site, locale), [state.site, locale]);
  useEffect(() => {
    if (description.name || pageTitle) document.title = [pageTitle, description.name || 'Jalna Sports Carnival', description.season].filter(Boolean).map(part => t(part)).join(' · ');
  }, [pageTitle, description.name, description.season, language]);
  return { ...description, loading: state.loading, error: state.error, reload };
}

export type LiveSite = ReturnType<typeof useLiveSite>;

// The schedule and both public match lists use the same published snapshot.
export function usePublishedDraws() {
  const [state, setState] = useState<{ draws: PublishedDraw[]; loading: boolean; error: boolean }>({
    draws: [], loading: true, error: false,
  });
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const draws = publishedDraws(await getPublic('draws'));
        if (alive) setState({ draws, loading: false, error: false });
      } catch {
        if (alive) setState(current => ({ ...current, loading: false, error: true }));
      } finally {
        if (alive) timer = setTimeout(load, 15_000);
      }
    }
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [revision]);
  return { ...state, retry: () => setRevision(value => value + 1) };
}
