# alimohsin.com

The site of Ali Mohsin: less busywork for your business. Live at [alimohsin.com](https://alimohsin.com).

A pixel name, then a story told by one pile of 3D cubes as you scroll: a small business, the busywork around it, one machine that does the work, and the business grown. Then a calendar to book a call.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check and build into dist/
npm run lint
```

A push to `main` puts the site live (GitHub Pages).

## Where things are

| Path | What |
|---|---|
| `src/data/portfolio.ts` | All the words, links and tools. Edit text here. |
| `src/gl/story.ts` | The 3D story: each picture is a list of cubes, drawn in one WebGL call. |
| `src/gl/pixels.ts` | The pixel name on the first screen. |
| `src/gl/engine.ts` | The background and the photo's pixel edges. |
| `src/components/` | The page parts: first screen, story, booking, tools page. |
| `src/lib/theme.ts` | Light, dark or automatic. |
| `tools/index.html` | The page [alimohsin.com/tools](https://alimohsin.com/tools/). |
| `public/tools/budget/` | [Monthly Budget](public/tools/budget), a planner in one file. |
| `scripts/booking/Code.gs` | The booking calendar, a Google Apps Script. |

## Good to know

- Works without WebGL, and stands still when the device asks for less motion.
- Fonts are self-hosted under the SIL Open Font License. Licences: `src/assets/fonts/`.
