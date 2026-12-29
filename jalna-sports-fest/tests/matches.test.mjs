import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesFrom, matchList, publishedDraws } from '../src/carnival/matches.ts';

const entries = [{ id: 'a', name: 'East' }, { id: 'b', name: 'West' }];
const draw = { event: 'Football|Open', entries, rounds: [
  [{ a: 'a', bye: true, winner: 'a' }, { a: 'b', b: 'c', winner: 'b', score: '2-0' }],
  [{ a: 'a', b: 'b', time: '2027-01-08T19:00:00Z', court: '2' }],
] };

test('only published matches are listed and byes do not count as wins', () => {
  const matches = matchesFrom(publishedDraws({ draws: [draw, { ...draw, published: false }] }));
  assert.equal(matches.length, 2);
  const [result] = matchList(matches, true);
  assert.equal(result.score, '2-0');
  assert.deepEqual(result.sides, [{ name: 'West', won: true }, { name: '', won: false }]);
  const [fixture] = matchList(matches, false);
  assert.equal(fixture.day, '2027-01-09');
  assert.equal(fixture.court, '2');
  assert.equal(fixture.sport, 'Football');
  assert.equal(fixture.category, 'Open');
  assert.equal(fixture.roundSize, 2);
});

test('fixtures sort earliest first with undecided slots last and results sort newest first', () => {
  const times = ['', '2027-01-10T02:00:00Z', '2027-01-08T02:00:00Z'];
  const games = times.map(time => ({ time, a: 'a', b: null }));
  const matches = matchesFrom([{ ...draw, rounds: [games, games.map(g => ({ ...g, b: 'b', winner: 'a' }))] }]);
  assert.deepEqual(matchList(matches, false).map(m => m.day), ['2027-01-08', '2027-01-10', '']);
  assert.deepEqual(matchList(matches, true).map(m => m.day), ['2027-01-10', '2027-01-08', '']);
});

test('results retain score notes, structured scores, walkovers and scoreless wins', () => {
  const games = [
    { score: '1-1 (penalties)', scoreData: { note: 'penalties' } },
    { scoreData: { sets: [[11, 9], [11, 8]], note: 'retired' } },
    { scoreData: { walkover: true } },
    { scoreData: { points: [56, 45], wickets: [2, 3], overs: [6.2, 7] } },
    {},
  ].map(m => ({ ...m, a: 'a', b: 'b', winner: 'a' }));
  const results = matchList(matchesFrom([{ ...draw, rounds: [games] }]), true);
  assert.deepEqual(results.map(m => m.score), ['1-1 (penalties)', '11–9, 11–8 · retired', 'Walkover', '56–45', '']);
  assert.equal(results[3].innings[0].overs, 6.2);
});

test('malformed snapshots are distinguished from a valid empty response', () => {
  assert.throws(() => publishedDraws({}));
  assert.throws(() => publishedDraws({ draws: [{ ...draw, rounds: [null] }] }));
  assert.deepEqual(publishedDraws({ draws: [] }), []);
});
