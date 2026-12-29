Initialized project context.

## Project summary

- **Project:** Personal Portfolio
- **Stack:** ASP.NET / Blazor WebAssembly
- **Target framework:** `.NET 10.0`
- **Language:** C# 14
- **Solution:** `PersonalPortfolio.sln`
- **Main app project:** `src/PersonalPortfolio.Blazor`
- **Shared/library project:** `src/PersonalPortfolio.Library`
- **Package manager for Node tooling:** `npm`

## Structure

```plain text
PortfolioV2/
├── PersonalPortfolio.sln
├── README.md
├── global.json                    # Pins .NET 10 SDK (rollForward: latestFeature)
├── .github/
│   └── workflows/
│       ├── ci.yml                    # PR CI: build + UI tests
│       └── deploy.yml                # Deploy on push to main
├── prerender/
│   └── package.json
└── src/
    ├── PersonalPortfolio.Blazor/
    │   ├── App.razor
    │   ├── Program.cs
    │   ├── Pages/
    │   ├── wwwroot/
    │   └── PersonalPortfolio.Blazor.csproj
    └── PersonalPortfolio.Library/
        ├── Application/
        ├── Domain/
        ├── Infrastructure/
        ├── DependencyInjection.cs
        └── PersonalPortfolio.Library.csproj
```


## Key dependencies

- `Microsoft.AspNetCore.Components.WebAssembly`
- `Microsoft.AspNetCore.Components.WebAssembly.DevServer`
- `Microsoft.AspNetCore.Components.Web`
- `MudBlazor`
- [`react-snap-blood`](https://github.com/Andrick-Mercado/react-snap-blood), react-snap rewritten in Blood, for prerendering. "react-snap" in this repository means this program; it reads the same `reactSnap` settings

## SEO notes

- The canonical host is the custom domain `https://andrick-mercado.dev` (`andrick-mercado.github.io` redirects to it). Its `CNAME` file lives only on `deployment-branch`, where the deploy action preserves it.
- Page URLs end in a slash (`RouteMapper`), because GitHub Pages redirects the slashless form.
- `wwwroot/robots.txt` and `wwwroot/sitemap.xml` list all crawlable routes.
- `index.html` holds site-wide meta tags and JSON-LD (`Person` + `WebSite`).
- Each page renders the `SeoHead` component for its title, robots, meta description, canonical link, Open Graph/Twitter tags, and JSON-LD (`Domain/StructuredData.cs`); react-snap bakes them into the prerendered HTML, and `SeoHead.razor.js` removes the baked copies after boot. Unknown pages pass `NoIndex`.
- Shared URL/description helpers: `PersonalPortfolio.Library/Domain/SeoConstants.cs` and `MiExtensions.ToMetaDescription`.
- The `reactSnap.include` array in `prerender/package.json` must stay in sync with `sitemap.xml` whenever `websiteData.json` adds or removes an `otherPages` endpoint or a card `slug`.
- Every card `slug` also needs a social card at `wwwroot/images/og/<slug>.jpg`; rerun `npm run og` in `tools/seo` to generate them.

## Design notes

- The site is a dark-only game console home screen. It is built from MudBlazor components. Colors and type sizes live in `ThemeManager.cs`; `wwwroot/css/console.css` holds only what components and theme cannot express.
- Tabs, tiles and panels are built from `websiteData.json` by `ConsoleContent.cs`. A project's `group` must be one of its page's `groups`; jobs and degrees use `tileLabel`.
- After adding or replacing a picture in `wwwroot/images`, or giving a project another one, rerun `npm run small-images` in `tools/media`. It writes the copies for tiles, phones and clip stills, and lists them in `ImageSources.cs`.
- Opening a tile or tab should render as little as possible, because rendering is the slow part on phones. `ConsoleTile`, `ConsoleTabs` and `ConsolePanel` are components of their own for that reason, and `ConsoleStage` switches off Blazor's automatic render around events, so its event handlers call `StateHasChanged` themselves.
- The page that a visit starts on contains every row and panel, hidden, for crawlers. Pages opened from within the app render a row or panel when it is first opened (`_rendersAll` in `ConsoleStage.razor`).
- Fonts are self-hosted; `tools/media/fetch-fonts.mjs` downloads them.

## Startup notes

- After react-snap, `prerender/inline-styles.mjs` puts all styles into each page's HTML, so the published site requests no stylesheet. It leaves out MudBlazor's rules for classes whose name occurs neither in a prerendered page nor in the source. A class that only a MudBlazor component adds, and only while the app runs, is therefore missing: `tests/e2e/specs/styles.spec.mjs` fails when that happens. Paths in `console.css` and `fonts.css` have to start with a slash.
- .NET has no time zones here (`InvariantTimezone`), so `TimeZoneInfo` knows only UTC. Use the browser for local times, as `sanDiegoTime` does. Publishing with this setting requires the `wasm-tools` workload.
- The site data and the clock's time come from the browser (`loadSiteData` and `sanDiegoTime` in `index.html`): `HttpClient` and .NET's time zones are slow to start up in WebAssembly.
- Touch devices (`pointer: coarse`) do not boot the WebAssembly app on page load. Pages with tiles boot it only on a key press, other pages on the first scroll, key press or tap. The script at the end of `wwwroot/index.html` decides; `canWait()` lists the pages that must boot right away.
- Tiles, tabs, the back button, arrow keys and Escape work without the app. The script right behind `#app` in `index.html` does it until the app takes over, on phones usually for the whole visit. It has to do what `ConsoleStage.razor` and `BackdropLayers.razor` do, and reads the `data-id` and `data-backdrop*` attributes of the tiles: a change to how browsing works belongs in both places.
- A page is prerendered once, with its first tile open, and the server never sees the `#` part of an address. The same script opens the tile or tab that the address names before the first paint.
- The app reads the address early in its start. `takeOver()` in `index.html` opens a tile that was pressed after that. `tests/e2e/specs/startup.spec.mjs` covers it.
- Blazor raises no `LocationChanged` when only the `#` part of the address changes, so tiles and tabs also call `Open` themselves (`ConsoleStage.razor`).
- A component that has to do something before the visitor scrolls or taps will not run in time on phones, and on pages with tiles it may never run there. Add its page to `canWait()`.
- When the app cannot start (no WebAssembly, or a failed download), the page simply stays static: tiles, tabs and links keep working. Without JavaScript, the `<noscript>` styles in `index.html` list every panel.

## Build / run notes

Typical local run command:

```shell script
dotnet run --project src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj
```


Publish command used by CI:

```shell script
dotnet publish src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj -c Release -o prerender/output --nologo
```


## CI/CD

Two workflows:

- **`.github/workflows/ci.yml`** — Runs on pull requests to `main`. Publishes the Blazor project, then prerenders it with react-snap and runs the Playwright suite in `tests/e2e`. Also callable from other workflows. Does not deploy.
- **`.github/workflows/deploy.yml`** — Runs on push to `main` (except Markdown-only changes) or by hand. Calls `ci.yml`, then deploys the site it tested (the `prerendered-site` artifact) to the `deployment-branch`. A failing build or UI test skips the deploy.

The build in `ci.yml` uses:
- `.NET 10.0.x` (pinned via `global.json` with `rollForward: latestFeature`)
- The `wasm-tools` workload, which makes the published .NET runtime about 0.6 MB (gzipped) smaller. Publishing needs it, also locally (`dotnet workload install wasm-tools`), because of `InvariantTimezone`
- NuGet caching

When upgrading to a new major .NET version, update `dotnet-version` in `ci.yml` and the `version` field in `global.json`.
