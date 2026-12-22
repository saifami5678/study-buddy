// Tests the collector with made-up pages, without using the internet. Run: node tests/web.mjs
import assert from 'node:assert';
import { tidy, reason, names } from '../ai/web.mjs';
const old = '2026-01-01T00:00:00Z', page = (o) => ({ title: 'Stoma', extract: 'A stoma (plural: stomata) is a small opening in a leaf. Gases move through it. Guard cells open and close it.', revisions: [{ revid: 1, timestamp: old }], categories: [{ title: 'Category:Plant anatomy' }], redirects: [], ...o });
assert.equal(tidy('Osmosis (/ɒzˈmoʊsɪs/) is a process. It moves water.'), 'Osmosis is a process. It moves water.');
assert.equal(tidy('Mt. St. Helens is a volcano in the U.S. state of Washington. It erupted in 1980.'), 'Mt. St. Helens is a volcano in the U.S. state of Washington. It erupted in 1980.');
assert.equal(reason(page()), ''); assert.equal(reason(page({ missing: true })), 'missing');
assert.match(reason(page({ categories: [{ title: 'Category:Living people' }] })), /not used/); assert.match(reason(page({ categories: [{ title: 'Category:Diseases and disorders' }] })), /not used/); assert.match(reason(page({ pageprops: { disambiguation: '' } })), /meanings/);
assert.equal(reason(page({ revisions: [{ revid: 2, timestamp: new Date().toISOString() }] })), 'recent'); assert.match(reason(page({ extract: 'Short.' })), /short/); assert.match(reason(page({ extract: 'The formula is {\\displaystyle x^2} and it is used for many things in maths.' })), /text/);
assert.deepEqual(names(page({ title: 'Stoma (botany)', redirects: [{ title: 'Stomas' }, { title: 'Leaf pore' }, { title: 'Stomatal pores' }, { title: 'IT' }, { title: 'STOMA' }] })), ['Stoma', 'Leaf pore', 'Stomatal pores']);
console.log('The collector refuses what it should.');
