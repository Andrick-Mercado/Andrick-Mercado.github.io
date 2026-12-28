Initialized project context.

## Project summary

- **Project:** Personal Portfolio
- **Stack:** Blazor components rendered to static HTML; plain CSS and JavaScript in the browser
- **Target framework:** `.NET 10.0`
- **Language:** C# 14
- **Solution:** `PersonalPortfolio.sln`
- **Site generator:** `src/PersonalPortfolio.Blazor`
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
└── src/
    ├── PersonalPortfolio.Blazor/
    │   ├── Document.razor
    │   ├── Program.cs
    │   ├── wwwroot/
    │   └── PersonalPortfolio.Blazor.csproj
    └── PersonalPortfolio.Library/
        ├── Application/
        ├── Domain/
        ├── Infrastructure/
        └── PersonalPortfolio.Library.csproj
```


## Key dependencies

- `Microsoft.AspNetCore.Components.Web` (`HtmlRenderer`), at build time only

## SEO notes

- The canonical host is the custom domain `https://andrick-mercado.dev` (`andrick-mercado.github.io` redirects to it). Its `CNAME` file lives only on `deployment-branch`, where the deploy action preserves it.
- Page URLs end in a slash (`RouteMapper`), because GitHub Pages redirects the slashless form.
- `wwwroot/robots.txt` and `wwwroot/sitemap.xml` list all crawlable routes.
- `Document.razor` holds site-wide meta tags and JSON-LD (`Person` + `WebSite`).
- Each page renders the `SeoHead` component for its title, robots, meta description, canonical link, Open Graph/Twitter tags, and JSON-LD (`Domain/StructuredData.cs`). `404.html` passes `NoIndex`.
- Shared URL/description helpers: `PersonalPortfolio.Library/Domain/SeoConstants.cs` and `MiExtensions.ToMetaDescription`.
- `sitemap.xml` must be updated whenever `websiteData.json` adds or removes an `otherPages` endpoint or a card `slug`.
- Every card `slug` also needs a social card at `wwwroot/images/og/<slug>.jpg`; rerun `npm run og` in `tools/seo` to generate them.

## Design notes

- The site is a dark-only game console home screen. Colors and layout live in `wwwroot/css/console.css`.
- Tabs, tiles and panels are built from `websiteData.json` by `ConsoleContent.cs`. A project's `group` must be one of its page's `groups`; jobs and degrees use `tileLabel`.
- Fonts are self-hosted; `tools/media/fetch-fonts.mjs` downloads them.

## Browser notes

- Components are rendered once, by `Program.cs`. `@onclick`, `OnAfterRender` and `IJSRuntime` do nothing: put behaviour in `wwwroot/js`.
- `ConsoleStage.razor` renders every tile and panel; `console.js` moves the selection. `media.js` plays clips and loads embeds.
- Browsers keep styles and scripts for hours after a deploy. `Document.razor` links them with a content hash (`?v=`), so link new ones through `Asset()` too.

## Build / run notes

Typical local run command:

```shell script
dotnet run --project src/PersonalPortfolio.Blazor   # writes the site to output/
node tests/e2e/server.mjs                           # serves it on http://127.0.0.1:8590
```


## CI/CD

Two workflows:

- **`.github/workflows/ci.yml`** — Runs on pull requests to `main`. Generates the site and runs the Playwright suite in `tests/e2e`. Also callable from other workflows. Does not deploy.
- **`.github/workflows/deploy.yml`** — Runs on push to `main` (except Markdown-only changes) or by hand. Calls `ci.yml`, then deploys the site it tested (the `prerendered-site` artifact) to the `deployment-branch`. A failing build or UI test skips the deploy.

The build in `ci.yml` uses:
- `.NET 10.0.x` (pinned via `global.json` with `rollForward: latestFeature`)
- NuGet caching

When upgrading to a new major .NET version, update `dotnet-version` in `ci.yml` and the `version` field in `global.json`.
