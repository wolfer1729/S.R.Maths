// The files around the lessons: the offline list, the install details, and names that would clash.
import fs from 'node:fs'; import assert from 'node:assert/strict';
import { read, scripts, world, attempt, finish } from './load.mjs';
const here = f => fs.existsSync(new URL('../' + f, import.meta.url));

attempt('offline copy', () => {                                      // sw.js must list every file the page needs
  const kept = [...read('sw.js').match(/FILES = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]), page = read('index.html');
  const css = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]), links = [...page.matchAll(/<link rel="(?:manifest|apple-touch-icon)" href="([^"]+)"/g)].map(m => m[1]);
  const fonts = css.flatMap(f => [...read(f).matchAll(/url\(["']?\.\.\/([^"')]+)/g)].map(m => m[1])), icons = JSON.parse(read('manifest.webmanifest')).icons.map(x => x.src);
  const needed = ['./', 'index.html', ...scripts, ...css, ...links, ...fonts, ...icons];
  assert.deepEqual(needed.filter(f => !kept.includes(f)), [], 'missing from FILES in sw.js:');
  assert.deepEqual(kept.filter(f => f !== './' && !here(f)), [], 'listed in sw.js but not there:');
  assert.equal(new Set(kept).size, kept.length, 'a file is listed twice in sw.js');
});
attempt('install details', () => {
  const m = JSON.parse(read('manifest.webmanifest'));
  for (const k of ['name', 'short_name', 'start_url', 'display', 'background_color', 'theme_color']) assert(m[k], `manifest has no ${k}`);
  assert(m.icons.some(x => x.sizes === '192x192') && m.icons.some(x => x.sizes === '512x512') && m.icons.some(x => x.purpose === 'maskable'), 'an icon size is missing');
  assert(m.screenshots.some(x => x.form_factor === 'wide') && m.screenshots.some(x => x.form_factor === 'narrow'), 'Chrome wants a wide and a narrow screenshot');
  for (const { src, sizes } of [...m.icons, ...m.screenshots]) {
    const png = fs.readFileSync(new URL('../' + src, import.meta.url));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, `${src} is not the size the manifest says`);
  }
});
attempt('names', () => {                                             // all scripts share one world, so a name used twice stops the page
  const seen = new Map();
  for (const f of scripts) for (const [, a, b] of read(f).matchAll(/^(?:(?:async )?function (\w+)|(?:const|let|class) (\w+|\[.*?\]|\{.*?\}))/gm)) {
    for (const name of (a || b).match(/\w+/g)) { assert(!seen.has(name), `${name} is declared in ${seen.get(name)} and again in ${f}`); seen.set(name, f); }
  }
  assert(seen.size > 100, 'found too few names to trust this check');
});
attempt('older tablets', () => {                                     // words Chrome 80 does not know
  for (const f of [...scripts, 'sw.js']) for (const bad of [/\.at\(-/, /\.replaceAll\(/, /\(\?<[=!]/, /[?&|]{2}=/, /\.findLast/, /structuredClone/, /Object\.hasOwn/, /\.toSorted|\.toReversed/]) assert(!bad.test(read(f)), `${f} uses ${bad}, which older tablets do not know`);
});
attempt('languages', () => {                                         // a browser set to a language the site does not have must get English, not a blank page
  for (const asked of ['en', 'te', 'xx', 'constructor', '']) {
    const { LANG, LANGUAGES, num } = world(asked, 'LANG, LANGUAGES, num');
    assert.equal(LANG, Object.keys(LANGUAGES).includes(asked) ? asked : 'en', `asked for "${asked}"`);
    assert.equal(num(1234.5), '1,234.5', `numbers in ${LANG}`);
  }
});
finish('offline list, install details, names, old-tablet rules and languages');
