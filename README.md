# Personal Portfolio

A personal portfolio and interactive resume website built with .NET 10 Blazor WebAssembly, MudBlazor, and a react-snap prerendering step, deployed automatically to GitHub Pages.

[![CI](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/ci.yml)
[![Deploy](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/deploy.yml)
[![GitHub issues](https://img.shields.io/github/issues/Andrick-Mercado/Andrick-Mercado.github.io)](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/issues)
[![.NET](https://img.shields.io/badge/.NET-10.0-512BD4)](https://dotnet.microsoft.com/)
[![MudBlazor](https://img.shields.io/badge/MudBlazor-9.17.0-594AE2)](https://mudblazor.com/)

Live site: [andrick-mercado.dev](https://andrick-mercado.dev/)

## Overview

This repository is the source for my personal portfolio site. It is a single-page Blazor WebAssembly application that renders resume and portfolio content from a JSON data file as a game console home screen, and prerendered to static HTML so that the published pages load fast and are crawlable by search engines and link previews.

Because the repository is named `Andrick-Mercado.github.io`, GitHub Pages serves it as a user site. It is published at the custom domain [andrick-mercado.dev](https://andrick-mercado.dev/) (with the original `andrick-mercado.github.io` address still available as a fallback).

## Features

* **.NET 10 Blazor WebAssembly.** A client-side single-page application running entirely in the browser via WebAssembly, with no server-side runtime to host or pay for.
* **Console interface.** Every project and job is a tile; the selected one fills the screen with its picture or clip. Works with mouse, touch and arrow keys, from desktop down to mobile. Built from MudBlazor components and theme settings, with one small stylesheet for what those do not cover.
* **Static prerendering with react-snap.** Published output is crawled and prerendered by [react-snap-blood](https://github.com/Andrick-Mercado/react-snap-blood), a rewrite of [react-snap](https://github.com/stereobooster/react-snap) in Blood, so visitors and crawlers get meaningful HTML before the WASM payload finishes downloading.
* **Data-driven content.** Resume and portfolio content lives in `wwwroot/database/websiteData.json`, loaded through a repository/service layer, so updating the site is mostly a matter of editing data rather than markup.
* **Layered class library.** Domain, application, and infrastructure concerns are separated into `PersonalPortfolio.Library` and wired up with a single dependency-injection extension method.
* **Zero-touch deployment.** Every push to `main` builds, prerenders, tests, and publishes the site through GitHub Actions.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | .NET 10 / Blazor WebAssembly |
| Language | C# 14 |
| UI components | MudBlazor 9.17.0 |
| Prerendering | react-snap-blood (Chrome stable) |
| CI/CD | GitHub Actions |
| Hosting | GitHub Pages |

## Project structure

```text
Andrick-Mercado.github.io/
├── PersonalPortfolio.sln
├── AGENTS.md                      # Project context for AI coding agents
├── README.md
├── global.json                    # Pins the .NET SDK feature band for CI and local builds
├── .github/
│   └── workflows/
│       ├── ci.yml                    # Pull request CI (build + UI tests)
│       └── deploy.yml                # Deploy on push to main
├── prerender/
│   └── package.json               # react-snap configuration
├── tools/
│   └── media/                     # Images and media assets used by the site
└── src/
    ├── PersonalPortfolio.Blazor/  # Blazor WASM host application
    │   ├── App.razor
    │   ├── Program.cs
    │   ├── Pages/
    │   ├── wwwroot/
    │   │   └── database/
    │   │       └── websiteData.json
    │   └── PersonalPortfolio.Blazor.csproj
    └── PersonalPortfolio.Library/ # Shared Razor class library
        ├── Application/
        ├── Domain/
        ├── Infrastructure/
        ├── DependencyInjection.cs
        └── PersonalPortfolio.Library.csproj
```

### Architecture notes

`PersonalPortfolio.Blazor` is the WebAssembly entry point. `Program.cs` registers the root `App` component and a `HeadOutlet`, adds a scoped `HttpClient` bound to the host base address, registers MudBlazor services, and then calls the library's `AddBlazorLibraryAsync` extension.

`PersonalPortfolio.Library` is a Razor class library split into `Domain` (models), `Application` (components), and `Infrastructure` (data access such as `WebDatabaseService` and `WebsiteRepo`). `AddBlazorLibraryAsync` eagerly initializes the website repository over HTTP and registers it as a singleton. Initializing the repository during startup means content is available before the first component renders, which is what makes the prerendered output meaningful.

The console has four parts. `ConsoleContent` turns `websiteData.json` into tabs, tiles and panels; `ConsoleStage.razor` shows them and handles the arrow keys; `BackdropLayers.razor` fades between pictures and starts clips; `ConsoleState` is how a page tells the layout which tab is lit and what is behind the text. The open item is kept in the address (`/card/projects/#gravity`). Colors and type sizes are in `ThemeManager.cs`, the rest in `wwwroot/css/console.css`.

On touch devices the app does not boot when a page loads, because that blocks a phone's main thread for seconds. Two scripts in `wwwroot/index.html` stand in for it. The one right behind the page's HTML opens tiles and tabs, handles the arrow keys and plays clips until the app takes over. The one at the end downloads the app in the background and boots it when it is needed: on a key press while browsing tiles, on the first scroll, key press or tap on a case study. Pages the static HTML cannot stand in for (a video on the first screen, a page that was not prerendered) boot right away, as every page does on a desktop.

## Getting started

### Prerequisites

* [.NET 10 SDK](https://dotnet.microsoft.com/download) (10.0.x)
* The `wasm-tools` workload, required for release builds and AOT-related tooling
* [Node.js](https://nodejs.org/) and npm, only if you want to run the prerender step locally
* A recent Chrome or Chromium install, only if you want to run the prerender step locally

Install the WebAssembly workload once per machine:

```bash
dotnet workload restore
```

### Clone and run

```bash
git clone https://github.com/Andrick-Mercado/Andrick-Mercado.github.io.git
cd Andrick-Mercado.github.io
dotnet restore
dotnet run --project src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj
```

The console prints the local URL, typically `https://localhost:5001` or a similar port. Open it in a browser.

### Build a release bundle

```bash
dotnet publish src/PersonalPortfolio.Blazor/PersonalPortfolio.Blazor.csproj -c Release -o prerender/output --nologo
```

Static output lands in `prerender/output/wwwroot`. This is the exact command CI uses, so running it locally is the fastest way to reproduce a build failure.

### Run the prerender step locally

After publishing to `prerender/output`, [build react-snap-blood](https://github.com/Andrick-Mercado/react-snap-blood#use-it-on-your-computer) and run it from the `prerender` directory:

```bash
cd prerender
/path/to/react-snap
```

It uses the Chrome that is installed. To use another one:

```bash
PUPPETEER_EXECUTABLE_PATH="/path/to/chrome" /path/to/react-snap
```

The original also works with the same settings: `npx react-snap@1.23.0`.

Then put the styles each page uses into its HTML, so that the first paint does not wait for MudBlazor's whole stylesheet:

```bash
npm ci
node inline-styles.mjs
```

## Updating site content

Most content changes do not require touching Razor markup:

1. Edit `src/PersonalPortfolio.Blazor/wwwroot/database/websiteData.json`.
2. Add or replace any accompanying images under `tools/media/` and the app's `wwwroot` assets.
3. Run the site locally to confirm the new content renders correctly.
4. A project appears under the tab named by its `group`, which has to be one of the page's `groups`. Jobs and degrees show their `tileLabel` on the tile. An `imageUrl` becomes the tile and the backdrop.
5. If you added or removed a page (`otherPages` endpoint) or a card with a `slug`, update the route lists in `src/PersonalPortfolio.Blazor/wwwroot/sitemap.xml` and the `reactSnap.include` array in `prerender/package.json` so crawlers and the prerender step see the new routes.
6. New project images need a phone-sized copy (`npm run small-images` in `tools/media`), and each new `slug` needs a social card (`npm run og` in `tools/seo`).
7. Run the end-to-end suite (below), then commit and push to `main`; the deployment workflow handles the rest.

SEO infrastructure: `wwwroot/robots.txt` and `wwwroot/sitemap.xml` guide crawlers, `index.html` carries the site-wide JSON-LD structured data, and each page renders the `SeoHead` component for its title, meta description, canonical link, Open Graph tags, and page-level structured data. The canonical host is `https://andrick-mercado.dev`, set in `PersonalPortfolio.Library/Domain/SeoConstants.cs`.

The `websiteData.json` file is marked `CopyToOutputDirectory=PreserveNewest`, so edits are picked up on the next build without a clean.

## End-to-end tests

`tests/e2e` holds a Playwright suite that checks the prerendered site: every route, SEO tags, navigation, startup, media, not-found pages, and accessibility. Publish and prerender first, then:

```bash
cd tests/e2e
npm ci
npm test
```

See `tests/e2e/README.md` for options. CI runs the suite on every pull request, and again before every deploy.

## CI/CD

Two workflows handle continuous integration and deployment:

### CI (`.github/workflows/ci.yml`)
Runs on every pull request targeting `main`:
1. Check out the code.
2. Set up the .NET 10.0.x SDK (pinned by `global.json`).
3. Cache and restore NuGet packages.
4. Restore workloads with `dotnet workload restore`.
5. Publish the Blazor project in Release configuration.

A second job then prerenders that build with `react-snap` and runs the UI tests in `tests/e2e` against it. If a test fails, its screenshots are attached to the run as `ui-test-results`. If they all pass, the tested site is uploaded as `prerendered-site`. Nothing is deployed from a pull request.

### Deploy (`.github/workflows/deploy.yml`)
Runs on every push to `main` that changes more than Markdown files. It can also be started by hand with **Run workflow** on the Actions page:
1. Run the whole CI workflow above: build, prerender, and UI tests.
2. Only if it passes, download the `prerendered-site` artifact, so the files that are published are the ones that were tested.
3. Add a `.nojekyll` file.
4. Deploy `wwwroot` to the `deployment-branch` using [`JamesIves/github-pages-deploy-action@v4`](https://github.com/JamesIves/github-pages-deploy-action).

If the build or any UI test fails, the deploy job is skipped and the live site stays as it was. If a test failed by chance, use **Re-run failed jobs** on that run to try again.

GitHub Pages for this repository should be configured to serve from the `deployment-branch` branch at the root path.

When upgrading to a new major .NET version, only two lines need to change: `dotnet-version` in `ci.yml` and the `version` field in `global.json`. Workload restore handles the rest.

### A note on the base tag

The default `<base href="/">` is correct for this user site served from the root domain. Re-enable any base-tag rewriting only if this code is ever deployed as a project site under a subpath.

## Troubleshooting

* **Blank page after deploy, 404s on `_framework` files.** The `.nojekyll` file is missing from the published output, or Pages is pointed at the wrong branch.
* **Prerender step hangs or crashes.** Usually a Chrome/Puppeteer mismatch. Set `PUPPETEER_EXECUTABLE_PATH` to a modern Chrome binary.
* **Assets resolve to the wrong path.** Check that `<base href>` matches how the site is served, root for a user site, `/<repo>/` for a project site.
* **`wasm-tools` workload errors on publish.** Run `dotnet workload restore` and confirm the installed SDK is 10.0.x with `dotnet --info`.

## AI agent context

`AGENTS.md` at the repository root captures the project summary, structure, key dependencies, and build and deploy commands in a form intended for AI coding assistants. Keep it in sync when the stack, layout, or commands change.

## License

Copyright © Andrick Mercado. All rights reserved.

This is a personal project published for reference and portfolio purposes. It is not released under an open-source license, and the site content, resume text, and media assets are not licensed for reuse. Feel free to read the code for inspiration or open an issue with questions.
