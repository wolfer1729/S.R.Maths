# S.R.Maths

Visual maths lessons for children. Move a slider and the picture, the formula and the step-by-step working all change together. Every lesson has a 10-question quiz with three levels.

It is a plain website: no installation, no accounts, no adverts and no tracking. Best scores are saved only in the browser on that device.

## Lessons

| The four operations | Kinds of numbers | Using numbers |
| --- | --- | --- |
| Addition | Place value and rounding | Percentages |
| Subtraction | Negative numbers | Order of operations (BODMAS) |
| Multiplication | Decimals | Ratio |
| Division | Fractions | Powers and roots |
| | Fraction, decimal, percent | Averages |
| | Factors and multiples | Shapes |

Each of the four operations is taught with whole numbers, negative numbers, decimals and fractions. There is also a times-table grid and a printable formula book.

## Hosting

GitHub Pages serves the `main` branch at <https://wolfer1729.github.io/S.R.Maths/>. Every `git push` to `main` updates the site after a minute or two.

Pages has to be switched on once: open **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/ (root)**, and press **Save**.

To use the app without the internet, open `index.html` in a browser.

## Change or add a lesson

- `js/topics.js` holds every lesson: its sliders, picture, working, formulas and quiz question. Copy an existing one to start a new one.
- `js/core.js` draws the pictures.
- `js/app.js` runs the pages, sliders, quiz and saved scores.

After a change, run the checks (they need [Node.js](https://nodejs.org)):

```
node tests/check.mjs
node tests/pictures.mjs
```

The first solves every kind of quiz question again from its wording and works out every statement shown on the page. The second counts what each picture draws. A new lesson needs its own entry in both.

## Credits

The typeface is [Lexend](https://www.lexend.com), used under the SIL Open Font License in `fonts/OFL.txt`.
