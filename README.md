# S.R.Maths

Maths lessons for children in English and Telugu (తెలుగు), taught with pictures that move. Open it at <https://wolfer1729.github.io/S.R.Maths/>.

Every lesson has three parts:

1. **Slideshow**: the idea in small steps. Things move, the sum stays in view, and the child decides when to go on. It can read each slide aloud.
2. **Play**: the child changes the numbers and picks the picture that makes sense to them: things to count, fingers, ten frames, number lines, bars, blocks, scales, pies and more.
3. **Practise**: ten questions, with a picture to help and the working after each answer.

Lessons open with small numbers, single digits wherever the topic allows it. Two bigger sizes are there when the child is ready.

There are no accounts, adverts or tracking. Best scores are saved only in the browser on that device.

## Lessons

| Start here | The four operations | Kinds of numbers | Using numbers |
| --- | --- | --- | --- |
| Counting | Addition | Place value and rounding | Percentages |
| More or less | Subtraction | Negative numbers | Order of operations (BODMAS) |
| Making 10 | Multiplication | Decimals | Ratio |
| | Division | Fractions | Powers and roots |
| | | Fraction, decimal, percent | Averages |
| | | Factors and multiples | Shapes |

Each of the four operations is taught with whole numbers, negative numbers, decimals and fractions. There is also a times-table grid and a printable formula book.

## English or Telugu

Press **తెలుగు** or **English** at the top of any page to change the language. The device remembers the choice. A browser that is set to Telugu shows Telugu from the first visit.

To send someone the Telugu version, use this link: <https://wolfer1729.github.io/S.R.Maths/?lang=te>.

Reading aloud in Telugu needs a Telugu voice on the device. If there is none, the page says so.

## Install it like an app

Open the site once with the internet on. After that it also works without it.

- **Chrome on a computer**: press **Install the app** on the first page, or the install icon at the end of the address bar.
- **Chrome on Android**: press **Install the app** on the first page, or open the ⋮ menu and choose **Add to Home screen**.
- **iPhone or iPad**: in Safari, press **Share**, then **Add to Home Screen**.

When the site changes, the installed app fetches the change in the background and shows it the next time it is opened.

## Why it teaches this way

| What the research says | What the lessons do |
| --- | --- |
| For a new idea, use single-digit or easy numbers, so the child can think about the idea ([WWC 2021][wwc21]) | Start with numbers a child can picture |
| Show objects, drawings and the written sum together ([WWC 2021][wwc21], [EEF][eef]) | Keep the sum under the picture on every slide |
| Show a worked example, then leave steps for the child to do, and say at once if they are right ([WWC 2021][wwc21]) | After the example, one question with the picture, then one without |
| Short steps that the learner moves through are understood better than one long animation ([Mayer][mayer]) | One small step on each slide, with **Next** and **Show me again** |
| Lively decoration can pull attention away from the maths ([Kaminski and Sloutsky 2013][plain]) | Plain pictures, where each colour has one job: blue is the first number, orange the second, green the answer |
| Counting means one number for each thing, and the last number says how many ([WWC 2013][wwc13]) | Number the things one by one in the counting slides |

[wwc21]: https://ies.ed.gov/ncee/wwc/PracticeGuide/26
[wwc13]: https://ies.ed.gov/ncee/wwc/PracticeGuide/18
[eef]: https://educationendowmentfoundation.org.uk/tools/guidance-reports/early-maths/
[mayer]: https://www.cambridge.org/core/books/multimedia-learning/segmenting-principle/37240877DDA0362355ADB39936027982
[plain]: https://news.osu.edu/look-something-shiny-how-some-textbook-visuals-can-hurt-learning/

## Hosting

GitHub Pages serves the `main` branch. Every `git push` to `main` updates the site after a minute or two.

Pages has to be switched on once: open **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**, and press **Save**.

## Change or add a lesson

It is a plain website with nothing to build. Open `index.html` in a browser to try a change.

| File | What is in it |
| --- | --- |
| `js/topics/` | the lessons: sliders, sentences, working, formulas and quiz questions |
| `js/slides/` | the slideshow of each lesson. `stage.js` explains how a deck is made |
| `js/core.js`, `js/pictures.js` | the drawings |
| `js/app.js` | pages, slideshow player, sliders, quiz, voice and saved scores |
| `js/te.js` | every text in Telugu, next to its English |
| `js/lang.js` | chooses the language and puts the numbers into the texts |
| `sw.js` | the list of files kept for use without the internet. Add a new file here too |

**To correct the Telugu**, open `js/te.js`, find the sentence and change the Telugu on the right. The top of the file explains the parts to keep, such as `{0}`, where the lesson puts a number.

**After changing an English text**, change it in `js/te.js` too, with its Telugu. The two are matched by the English text.

Then run the tests. They need [Node.js](https://nodejs.org) 20 or newer and take a few seconds:

```
node tests/run.mjs
```

They solve every kind of quiz question again from its wording, work out every sum shown on the page, count what each picture draws, and follow every piece on the slides. They also run every lesson in both languages, compare the numbers, colours, pictures and right answers, and check that Telugu sentences such as “9 నుండి 4 తీసివేస్తే 5” are true. A new lesson needs its own checks in `tests/check.mjs` and `tests/pictures.mjs`. The tests say what is missing.

## Credits

The typefaces are [Lexend](https://www.lexend.com) and [Noto Sans Telugu](https://fonts.google.com/noto/specimen/Noto+Sans+Telugu), used under the SIL Open Font License. Both licences are in `fonts/`.
