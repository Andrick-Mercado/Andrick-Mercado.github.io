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
├── prerender/output/              # Published site (not in Git)
└── src/
    ├── PersonalPortfolio.Blazor/
    │   ├── App.razor
    │   ├── Program.cs
    │   ├── Pages/
    │   ├── wwwroot/
    │   └── PersonalPortfolio.Blazor.csproj
    ├── PersonalPortfolio.Prerender/   # Console app: writes each page as HTML after publishing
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

## SEO notes

- The canonical host is the custom domain `https://andrick-mercado.dev` (`andrick-mercado.github.io` redirects to it). Its `CNAME` file lives only on `deployment-branch`, where the deploy action preserves it.
- Page URLs end in a slash (`RouteMapper`), because GitHub Pages redirects the slashless form.
- `wwwroot/robots.txt` and `wwwroot/sitemap.xml` list all crawlable routes.
- `index.html` holds site-wide meta tags and JSON-LD (`Person` + `WebSite`).
- Each page renders the `SeoHead` component for its title, robots, meta description, canonical link, Open Graph/Twitter tags, and JSON-LD (`Domain/StructuredData.cs`); prerendering writes them into the HTML, and `SeoHead.razor.js` removes the baked copies after boot. Unknown pages pass `NoIndex`.
- Shared URL/description helpers: `PersonalPortfolio.Library/Domain/SeoConstants.cs` and `MiExtensions.ToMetaDescription`.
- `sitemap.xml` must be updated whenever `websiteData.json` adds or removes an `otherPages` endpoint or a card `slug`.
- Every card `slug` also needs a social card at `wwwroot/images/og/<slug>.jpg`; rerun `npm run og` in `tools/seo` to generate them.

## Prerendering

- `src/PersonalPortfolio.Prerender` renders the app's own router and pages with Blazor's `HtmlRenderer` and writes one HTML file per route of `websiteData.json`, plus `404.html`, into the published `wwwroot`. No browser or Node is involved. It compiles `App.razor` and `Pages/` of the app itself, because a reference to the app would build a WebAssembly runtime too.
- `OnAfterRender` does not run while prerendering, so everything that needs JavaScript belongs there. Calling JavaScript earlier fails the build. A new service that components inject has to be registered in `PrerenderServices.cs` as well as in the app.
- It replaces `<div id="app">Loading...</div>` in `index.html`, so it works once per publish.

## Design notes

- The site is a dark-only game console home screen. It is built from MudBlazor components. Colors and type sizes live in `ThemeManager.cs`; `wwwroot/css/console.css` holds only what components and theme cannot express.
- Tabs, tiles and panels are built from `websiteData.json` by `ConsoleContent.cs`. A project's `group` must be one of its page's `groups`; jobs and degrees use `tileLabel`.
- Fonts are self-hosted; `tools/media/fetch-fonts.mjs` downloads them.

## Startup notes

- Touch devices (`pointer: coarse`) boot the WebAssembly app on the first scroll, key press or tap, not on page load. The script at the end of `wwwroot/index.html` decides; `canWait()` lists the pages that must boot right away.
- Tiles need the app. A tile pressed before it has booted changes the address, which starts the app; the app then opens what the address names. `tests/e2e/specs/startup.spec.mjs` covers it.
- Blazor raises no `LocationChanged` when only the `#` part of the address changes, so tiles and tabs also call `Open` themselves (`ConsoleStage.razor`).
- A component that has to do something before the visitor scrolls or taps will not run in time on phones. Add its page to `canWait()`.
- When the app cannot start (no WebAssembly, or a failed download), `browseWithoutApp()` in `index.html` lists every panel with the styles of the `<noscript id="without-app">` block, and tiles scroll to their panel.

## Build / run notes

Typical local run command:

```shell script
dotnet run --project src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj
```


Publish commands used by CI:

```shell script
dotnet publish src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj -c Release -o prerender/output --nologo
dotnet run --project src/PersonalPortfolio.Prerender -c Release -- prerender/output/wwwroot
```


## CI/CD

Two workflows:

- **`.github/workflows/ci.yml`** — Runs on pull requests to `main`. Publishes and prerenders the site, then runs the Playwright suite in `tests/e2e`. Also callable from other workflows. Does not deploy.
- **`.github/workflows/deploy.yml`** — Runs on push to `main` (except Markdown-only changes) or by hand. Calls `ci.yml`, then deploys the site it tested (the `prerendered-site` artifact) to the `deployment-branch`. A failing build or UI test skips the deploy.

The build in `ci.yml` uses:
- `.NET 10.0.x` (pinned via `global.json` with `rollForward: latestFeature`)
- The `wasm-tools` workload, which makes the published .NET runtime about 0.6 MB (gzipped) smaller. It is optional for local builds: without it, publish works but the download is larger
- NuGet caching

When upgrading to a new major .NET version, update `dotnet-version` in `ci.yml` and the `version` field in `global.json`.
