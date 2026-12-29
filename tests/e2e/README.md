# End-to-end tests

Playwright tests for the published, prerendered site: the same files GitHub Pages serves.

```shell
# 1. Build the site (from the repository root)
dotnet publish src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj -c Release -o prerender/output --nologo
(cd prerender && npx react-snap && npm ci && node inline-styles.mjs)

# 2. Run the tests
cd tests/e2e
npm ci
npx playwright install chromium   # skip if the browser is already installed
npm test
```

`npm test -- -g "tabs"` runs matching tests, `npm test -- --project=mobile` one viewport.

| Variable | Default | Meaning |
| --- | --- | --- |
| `SITE_ROOT` | `../../prerender/output/wwwroot` | Site to test, relative to this folder |
| `E2E_PORT` | `8590` | Port of the local server |
| `E2E_WORKERS` | `4` | Tests run in parallel |
| `E2E_CHROMIUM` | | Path of a Chromium to use instead of Playwright's own |

## What is where

- `specs/static.spec.mjs`: files as crawlers get them, without JavaScript (metadata, sitemap, images).
- `specs/routes.spec.mjs`: every route in the running app (boot, layout, axe), and unknown addresses.
- `specs/styles.spec.mjs`: pages need no stylesheet, and no MudBlazor style that the app uses was left out.
- `specs/behaviour.spec.mjs`: tiles, tabs, keys, case studies, backdrop, resume and videos.
- `specs/startup.spec.mjs`: when the app starts, that tiles, tabs and keys work before that, and that the static page shows what the address names.
- `site.mjs`: routes and expected content, read from `prerender/package.json`, `websiteData.json` and `sitemap.xml`. New pages are tested without changes here.
- `env.mjs`: the variables above.
- `server.mjs`: static server that mimics GitHub Pages (redirects, gzip, ranges, `404.html`).

Third-party hosts are stubbed, so the tests need no network. `open()` starts the app
and waits until it has replaced the prerendered markup; `visit()` leaves the start to the page.
