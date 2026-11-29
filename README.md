# Math Visualizer

**English** · [한국어](README.ko.md)

Interactive pictures of math ideas: graphs you can drag, shapes you can reshape, equations you can solve on a balance scale. Change a number and watch the picture and the explanation update together.

**Live site:** https://math.stories-lab.com (open the app directly: [/app/](https://math.stories-lab.com/app/)) · Korean version: https://math.stories-lab.com/ko/

![Algebra tab: (x + 2)(x + 3) drawn as an area model of tiles](docs/screenshots/alg.png)

## What's inside

| Tab | Scenes |
| --- | --- |
| **Functions** | Type any `y = f(x)` (with sliders for letters like `a`, `k`), or start from linear, quadratic, cubic, absolute value, rational, square root, exponential, log and trig presets. Intercepts, extrema and a tangent line at the mouse. |
| **Algebra** | Expanding and factoring with an area model · completing the square with tiles · solving equations on a balance scale · absolute value as distance · why the inequality sign flips · arithmetic and geometric sequences · sum of an arithmetic sequence |
| **Geometry** | Drag the points: interior and exterior angles · triangle centers · Pythagorean theorem · trig ratios · inscribed and central angles · dividing a segment |
| **Equations** | Linear equations and systems · quadratic equations · parabola and line · circle and line · linear and quadratic inequalities, each with a worked solution in exact form (fractions, simplified roots) |
| **Calculus** | Limits · average rate → derivative · derivative and monotonicity · Riemann sums · fundamental theorem of calculus, with ▶ animations for h → 0 and n → ∞ |
| **SAT Tricks** | A multi-line graphing calculator with worked SAT-style problems: solving by graphing, systems, max/min, finding a constant with a slider, systems of inequalities, circles, line of best fit |

The Functions and SAT Tricks tabs can save the current graph as a GeoGebra file (`.ggb`): functions, equations, inequalities, points, sliders, table data with its fit line, and the view. The file is built in the browser (`js/ggb.js`), with no server and no library.

The Korean page (`/ko/`) replaces SAT Tricks with a glossary of English math terms that are easy to mix up (87 terms, with a quiz mode).

<table>
<tr>
<td><img src="docs/screenshots/geo.png" alt="Geometry tab: triangle with draggable points and angle sum"></td>
<td><img src="docs/screenshots/calc.png" alt="Calculus tab: limit of (x²−1)/(x−1) as x approaches 1"></td>
</tr>
<tr>
<td><img src="docs/screenshots/eq.png" alt="Equations tab: solving a linear equation with a graph"></td>
<td><img src="docs/screenshots/sat.png" alt="SAT Tricks tab: graphing calculator with expressions"></td>
</tr>
</table>

## Run it locally

No build step and no dependencies to install. You only need Python 3.

```bash
python3 serve.py
```

Then open http://localhost:5178 for the landing page, or http://localhost:5178/app/ for the app. `serve.py` serves the `public/` folder with caching turned off, so edits show up on reload. (`npm run dev` does the same thing.)

## How the code is organized

```
public/
  index.html          landing page (EN)   ko/index.html       landing page (KO)
  app/index.html      the app (EN)        ko/app/index.html   the app (KO)
  landing.css         landing styles      llms.txt, robots.txt, sitemap.xml   for search engines and AI readers
  style.css           app styles          favicon.svg, img/      icon, screenshots, social preview
  js/
    strings.js        T(key, english) — UI text lookup; Korean text is in js/ko/strings.js
    parser.js         expression parser (implicit multiplication, sin2x, x^(2/3), …)
    graph.js          coordinate-plane canvas: pan, zoom, key points, tangent
    geometry.js       canvas board with draggable points for the Geometry tab
    *-scenes.js       the scenes of each tab (data + draw + explanation)
    scene-ui.js       shared controls: scene list, mode/step buttons, sliders with ▶ playback, checkboxes
    *-app.js          each tab's screen (canvas or graph + info panel), built on scene-ui.js
    tabs.js           tab switching (remembers the tab in the URL hash)
    ko/               Korean text (strings.js) and the Korean-only glossary tab
```

Plain JavaScript loaded with `<script>` tags. Everything is drawn on `<canvas>`. Code comments are in Korean.

### Adding a scene

Each tab keeps an array of scenes. An Algebra scene, for example, looks like this:

```js
scenes.push({
  id: 'my-scene',
  group: T('alg.g.poly', 'Polynomials'),          // heading it is listed under
  name: T('alg.my.name', 'My scene'),
  params: [{ id: 'a', label: 'a', min: -5, max: 5, value: 2 }],   // become sliders
  equation: (v) => `y = ${v.a}x`,                  // shown above the sliders
  draw(ctx, w, h, v) {                             // draw on the canvas …
    // …
    return `<p>explanation for a = ${v.a}</p>`;    // … and return the info panel HTML
  },
});
```

Text goes through `T('key', 'English text')`. The English text is the fallback; add the same key to `public/js/ko/strings.js` for Korean. Every scene file is shared by both pages this way, so a logic fix only needs to be made once.

Run `npm test` before and after a change: it runs every scene about 2,200 times per language and compares the output with `tests/snapshots/`. If a change in output is intended, update the snapshots with `node tests/check.mjs --update`.

When you change a file, bump its `?v=N` in both app pages (`app/index.html`, `ko/app/index.html`) so browsers fetch the new version.

## Deploy

The site is static, served by Cloudflare Workers static assets (`wrangler.jsonc` points at `public/`). A tiny Worker (`worker/index.js`) runs only for search-engine verification files such as `/naver….html`, so they answer 200 directly instead of Cloudflare's redirect to the address without `.html`.

```bash
npm install
npx wrangler deploy
```

`wrangler.jsonc` has a `routes` entry for this site's own domain. If you fork the project, change or remove it; without it, the site deploys to a `*.workers.dev` address. Any static host (GitHub Pages, Netlify, …) also works: just serve `public/`.

## License

[MIT](LICENSE)
