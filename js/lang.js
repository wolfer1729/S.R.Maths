/* Which language to show. The English text in the code is the key, and a language file such as js/te.js
   holds the words for it, so every lesson is written only once:

     T`Add ${a} and ${b}`   looks up   'Add {0} and {1}'

   In a translation the gaps can come in any order. {0#} is only the number in that gap, and
   {0:one|many} picks a word: the first when that number is 1, the second when it is not.
   Anything after || in a key is a note for translators and is never shown. A language may have its own
   polish, which gets every finished text: in Telugu the ending after a number depends on that number. */
'use strict';
const LANGUAGES = {                                                 // js/te.js adds Telugu
  en: {
    name: 'English', numbers: 'en-US', voice: 'en', text: {},
    /* how to say what the voice cannot read by itself */
    power: n => ` to the power ${n} `,
    speech: [[/= \?/g, '= what?'], [/ \? /g, ' blank '], [/\|([^|]+)\|/g, ' the absolute value of $1 '], [/√/g, ' the square root of '], [/∛/g, ' the cube root of '], [/²/g, ' squared '], [/³/g, ' cubed '], [/(\d) : (\d)/g, '$1 to $2'], [/−/g, ' minus '], [/×/g, ' times '], [/÷/g, ' divided by ']]
  }
};

/* js/core.js calls this once, when every language file has been read. A language the site does not have gives English */
function pickLanguage() {
  const known = x => (Object.keys(LANGUAGES).includes(x) ? x : '');
  if (typeof document === 'undefined') return known(globalThis.START_LANG) || 'en';                    // the tests choose
  const asked = known(new URLSearchParams(location.search).get('lang'));
  let saved = '';
  try { if (asked) localStorage.setItem('sr-maths-lang', asked); saved = known(localStorage.getItem('sr-maths-lang')); } catch { /* private mode */ }
  return asked || saved || known((navigator.language || '').slice(0, 2)) || 'en';
}

const numberIn = x => parseFloat(String(x).replace(/<[^>]+>|,/g, '').replace('−', '-'));
function T(parts, ...gaps) {
  const key = typeof parts === 'string' ? parts : parts.reduce((s, p, i) => `${s}{${i - 1}}${p}`);
  const { text, polish } = LANGUAGES[LANG], said = text[key];
  const full = (said === undefined ? key : said).split('||')[0].replace(/\{(\d+)(#|:([^|{}]*)\|([^{}]*))?\}/g, (_, i, kind, one, many) =>
    (!kind ? gaps[i] : kind === '#' ? num(numberIn(gaps[i])) : Math.abs(numberIn(gaps[i])) === 1 ? one : many));
  return polish ? polish(full) : full;
}
