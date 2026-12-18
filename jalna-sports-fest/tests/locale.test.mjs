import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const context = { window: {}, document: { currentScript: { dataset: { react: '' } } } };
for (const file of ['messages', 'locale']) {
  runInNewContext(readFileSync(new URL('../public/landing/' + file + '.js', import.meta.url), 'utf8'), context);
}
const translate = context.window.jalnaTranslate;

for (const lang of ['mr', 'hi']) {
  test(lang + ' translates new category counts and availability without changing the numbers', () => {
    for (const text of ['27 matching categories', 'Open for entry · 43 of 64 places left', 'Team · 2 of 3 open', 'Under-16 Girls', '₹1,234 / team']) {
      const result = translate(text, lang);
      assert.doesNotMatch(result, /[a-z]/i);
      assert.deepEqual(result.match(/[0-9]+/g).sort(), text.match(/[0-9]+/g).sort());
    }
  });
  test(lang + ' translates multiline rules and preserves unknown names', () => {
    assert.doesNotMatch(translate('TEAM & ELIGIBILITY\n\n• LBW does not apply.', lang), /[a-z]/i);
    assert.equal(translate('Jalna Strikers XI', lang), 'Jalna Strikers XI');
    assert.equal(translate('Check eligibility', 'en'), 'Check eligibility');
  });
}
