# Personal Portfolio

A personal portfolio and interactive resume website whose pages are written in Blazor components and generated as static HTML, deployed automatically to GitHub Pages.

[![CI](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/ci.yml)
[![Deploy](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/actions/workflows/deploy.yml)
[![GitHub issues](https://img.shields.io/github/issues/Andrick-Mercado/Andrick-Mercado.github.io)](https://github.com/Andrick-Mercado/Andrick-Mercado.github.io/issues)
[![.NET](https://img.shields.io/badge/.NET-10.0-512BD4)](https://dotnet.microsoft.com/)

Live site: [andrick-mercado.dev](https://andrick-mercado.dev/)

## Overview

This repository is the source for my personal portfolio site. A .NET console application renders resume and portfolio content from a JSON data file to static HTML pages that look and work like a game console home screen. Visitors download plain HTML, CSS and two small scripts; Blazor only runs while the site is being generated.

Because the repository is named `Andrick-Mercado.github.io`, GitHub Pages serves it as a user site. It is published at the custom domain [andrick-mercado.dev](https://andrick-mercado.dev/) (with the original `andrick-mercado.github.io` address still available as a fallback).

## Features

* **Blazor as the page generator.** Razor components are rendered once with `HtmlRenderer`, so there is no WebAssembly, no framework script and no server.
* **Console interface.** Every project and job is a tile; the selected one fills the screen with its picture or clip. Works with mouse, touch and arrow keys, from desktop down to mobile.
* **Works right away.** All tiles and panels are in the HTML and a small script moves the selection. Without JavaScript every project can still be read.
* **Data-driven content.** Resume and portfolio content lives in `wwwroot/database/websiteData.json`, loaded through a repository/service layer, so updating the site is mostly a matter of editing data rather than markup.
* **Layered class library.** Domain, application, and infrastructure concerns are separated into `PersonalPortfolio.Library` and wired up with a single dependency-injection extension method.
* **Zero-touch deployment.** Every push to `main` generates, tests, and publishes the site through GitHub Actions.

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | .NET 10, Blazor components rendered to static HTML |
| Language | C# 14 |
| In the browser | HTML, CSS and JavaScript, no libraries |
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
├── tools/
│   └── media/                     # Images and media assets used by the site
└── src/
    ├── PersonalPortfolio.Blazor/  # Site generator
    │   ├── Document.razor         # <html> around every page
    │   ├── Program.cs             # Renders every page to a file
    │   ├── wwwroot/
    │   │   └── database/
    │   │       └── websiteData.json
    │   └── PersonalPortfolio.Blazor.csproj
    └── PersonalPortfolio.Library/ # Shared Razor class library
        ├── Application/
        ├── Domain/
        ├── Infrastructure/
        └── PersonalPortfolio.Library.csproj
```

### Architecture notes

`PersonalPortfolio.Blazor` is a console application. `Program.cs` reads `websiteData.json`, renders the home page, every card page, every case study and `404.html` with Blazor's `HtmlRenderer`, and writes them next to a copy of `wwwroot`. `Document.razor` is the HTML around each page.

`PersonalPortfolio.Library` is a Razor class library split into `Domain` (models), `Application` (components), and `Infrastructure` (data access such as `FileDatabaseService` and `WebsiteRepo`).

The console has three parts. `ConsoleContent` turns `websiteData.json` into tabs, tiles and panels; `ConsoleStage.razor` renders all of them at once, with only the selected ones visible; `wwwroot/js/console.js` moves the selection, changes the backdrop and handles the keyboard. The selected item is kept in the address (`/card/projects/#gravity`). Styles are in `wwwroot/css/console.css`.

Components never run in the browser, so `@onclick` and `OnAfterRender` do nothing. Anything interactive belongs in `wwwroot/js`: `console.js` for browsing, `media.js` for clips and embeds in case studies.

## Getting started

### Prerequisites

* [.NET 10 SDK](https://dotnet.microsoft.com/download) (10.0.x)
* [Node.js](https://nodejs.org/) and npm, only to look at the site locally or run the tests

### Clone and run

```bash
git clone https://github.com/Andrick-Mercado/Andrick-Mercado.github.io.git
cd Andrick-Mercado.github.io
dotnet run --project src/PersonalPortfolio.Blazor
node tests/e2e/server.mjs
```

The first command writes the site to `output`, the second serves it at `http://127.0.0.1:8590` the way GitHub Pages does. Use `dotnet watch run --project src/PersonalPortfolio.Blazor` to write it again after every change, and reload the browser.

## Updating site content

Most content changes do not require touching Razor markup:

1. Edit `src/PersonalPortfolio.Blazor/wwwroot/database/websiteData.json`.
2. Add or replace any accompanying images under `tools/media/` and the app's `wwwroot` assets.
3. Run the site locally to confirm the new content renders correctly.
4. A project appears under the tab named by its `group`, which has to be one of the page's `groups`. Jobs and degrees show their `tileLabel` on the tile. An `imageUrl` becomes the tile and the backdrop.
5. If you added or removed a page (`otherPages` endpoint) or a card with a `slug`, update `src/PersonalPortfolio.Blazor/wwwroot/sitemap.xml`. The page itself is generated without further changes.
6. New project images need a phone-sized copy (`npm run small-images` in `tools/media`), and each new `slug` needs a social card (`npm run og` in `tools/seo`).
7. Run the end-to-end suite (below), then commit and push to `main`; the deployment workflow handles the rest.

SEO infrastructure: `wwwroot/robots.txt` and `wwwroot/sitemap.xml` guide crawlers, `Document.razor` carries the site-wide JSON-LD structured data, and each page renders the `SeoHead` component for its title, meta description, canonical link, Open Graph tags, and page-level structured data. The canonical host is `https://andrick-mercado.dev`, set in `PersonalPortfolio.Library/Domain/SeoConstants.cs`.

## End-to-end tests

`tests/e2e` holds a Playwright suite that checks the generated site: every route, SEO tags, navigation, media, not-found pages, and accessibility. Generate it first, then:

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
4. Build the generator and write the site.

A second job then runs the UI tests in `tests/e2e` against those files. If a test fails, its screenshots are attached to the run as `ui-test-results`. If they all pass, the tested site is uploaded as `prerendered-site`. Nothing is deployed from a pull request.

### Deploy (`.github/workflows/deploy.yml`)
Runs on every push to `main` that changes more than Markdown files. It can also be started by hand with **Run workflow** on the Actions page:
1. Run the whole CI workflow above: generate and UI tests.
2. Only if it passes, download the `prerendered-site` artifact, so the files that are published are the ones that were tested.
3. Add a `.nojekyll` file.
4. Deploy it to the `deployment-branch` using [`JamesIves/github-pages-deploy-action@v4`](https://github.com/JamesIves/github-pages-deploy-action).

If the build or any UI test fails, the deploy job is skipped and the live site stays as it was. If a test failed by chance, use **Re-run failed jobs** on that run to try again.

GitHub Pages for this repository should be configured to serve from the `deployment-branch` branch at the root path.

When upgrading to a new major .NET version, only two lines need to change: `dotnet-version` in `ci.yml` and the `version` field in `global.json`.

### A note on the base tag

The default `<base href="/">` is correct for this user site served from the root domain. Re-enable any base-tag rewriting only if this code is ever deployed as a project site under a subpath.

## Troubleshooting

* **404s after deploy.** Pages is pointed at the wrong branch.
* **Assets resolve to the wrong path.** Check that `<base href>` matches how the site is served, root for a user site, `/<repo>/` for a project site.

## AI agent context

`AGENTS.md` at the repository root captures the project summary, structure, key dependencies, and build and deploy commands in a form intended for AI coding assistants. Keep it in sync when the stack, layout, or commands change.

## License

Copyright © Andrick Mercado. All rights reserved.

This is a personal project published for reference and portfolio purposes. It is not released under an open-source license, and the site content, resume text, and media assets are not licensed for reuse. Feel free to read the code for inspiration or open an issue with questions.
