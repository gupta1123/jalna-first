// Public draw fields from /api/carnival/v1/public/draws. Entrant IDs are local to a draw.
type Pair = [number, number];
type Game = {
  a?: string | null; b?: string | null; winner?: string | null; bye?: boolean;
  time?: string; court?: string; duration?: number; score?: string;
  scoreData?: { points?: Pair; sets?: Pair[]; wickets?: Pair; overs?: Pair; tiebreak?: Pair; note?: string; walkover?: boolean };
};

export type PublishedDraw = {
  event: string; champion?: string; sport?: string; category?: string; published?: boolean;
  entries: { id: string; name: string }[];
  rounds: Game[][];
};

export function publishedDraws(payload: { draws?: PublishedDraw[] }): PublishedDraw[] {
  if (!Array.isArray(payload?.draws)) throw new Error('Missing draws');
  const draws = payload.draws.filter(draw => draw.published !== false);
  for (const draw of draws) {
    if (typeof draw.event !== 'string' || !Array.isArray(draw.entries) ||
        !Array.isArray(draw.rounds) || !draw.rounds.every(round => Array.isArray(round) && round.every(game => game && typeof game === 'object'))) {
      throw new Error('Incomplete draw');
    }
  }
  return draws;
}

function resultText({ score, scoreData: data }: Game) {
  const note = data?.note?.trim();
  let value = score?.trim() || '';
  if (!value) {
    if (data?.walkover) value = 'Walkover';
    else if (data?.sets?.length) value = data.sets.map(set => set.join('–')).join(', ');
    else if (data?.points) {
      value = data.points.join('–');
      if (data.tiebreak) value += ' (' + data.tiebreak.join('–') + ')';
    }
  }
  return [value, note && !value.includes(note) ? note : ''].filter(Boolean).join(' · ');
}

const dayInIndia = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

export function matchesFrom(draws: PublishedDraw[]) {
  return draws.flatMap(draw => {
    const [sport, category] = draw.event.split('|');
    const names = new Map(draw.entries.map(entry => [entry.id, entry.name]));
    return draw.rounds.flatMap((round, index) => round.flatMap((game, position) => {
      // A bye can have a winner but is never a played match.
      if (game.bye) return [];
      const timestamp = Date.parse(game.time || '');
      const time = Number.isFinite(timestamp) ? timestamp : null;
      const data = game.scoreData;
      const innings = game.winner && (data?.wickets || data?.overs)
        ? data.points?.map((runs, i) => ({ runs, wickets: data.wickets?.[i], overs: data.overs?.[i] }))
        : undefined;
      const sides = [game.a, game.b].map(id => ({
        name: id ? names.get(id) || '' : '',
        won: Boolean(id && id === game.winner),
      }));
      return [{
        key: JSON.stringify([draw.event, index, position]),
        sport: draw.sport || sport, category: draw.category || category || '',
        roundSize: round.length * 2, sides, time,
        day: time === null ? '' : dayInIndia.format(time),
        court: game.court || '', duration: game.duration,
        completed: Boolean(game.winner), innings, score: game.winner ? resultText(game) : '',
      }];
    }));
  });
}

export type Match = ReturnType<typeof matchesFrom>[number];

export function matchList(matches: Match[], results: boolean) {
  return matches.filter(item => item.completed === results).sort((a, b) => {
    if (a.time === null || b.time === null) return Number(a.time === null) - Number(b.time === null);
    return results ? b.time - a.time : a.time - b.time;
  });
}
