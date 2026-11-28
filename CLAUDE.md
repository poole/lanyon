# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository overview

This is `dewei84.github.io`, a GitHub Pages site with two distinct kinds of content living side by side:

1. **A Jekyll family-memories blog** (site root) — a custom theme called "Composition", inspired by Piet Mondrian: one black grid with paper cells and red/yellow/blue colour blocks (Together = red, Chloe = yellow, Brian = blue), square corners, Archivo font, light and dark modes. It publishes short posts (mostly a video + a caption) about the author's family.
2. **Standalone single-page project apps** under `projects/` — self-contained HTML/CSS/JS pages unrelated to Jekyll, each its own mini-project with independent styling and no shared build system.

The site is served at `https://dewei.sg` (see `CNAME`) via GitHub Pages' native Jekyll build — there is no CI workflow and no committed `Gemfile`/`Gemfile.lock` (both are gitignored), so it relies on GitHub Pages' default Jekyll/gem versions rather than a pinned Bundler setup.

## Commands

There is no package manager, linter, or test suite in this repo. Development is Jekyll's standard local-serve loop:

```bash
bundle install          # first time only, if you have a local Gemfile/gems
bundle exec jekyll serve   # serve at http://localhost:4000 with live rebuild
# or, without Bundler:
jekyll serve
```

There are no build/lint/test commands to run — verify changes by serving the site locally and checking pages in a browser, or by opening the relevant `projects/*/index.html` file directly (they need no server since they're static, dependency-free HTML files).

## Architecture

### Jekyll blog (site root)

- `_config.yml` — site settings (title, tagline, `baseurl`, `permalink: pretty`, `paginate: 5`, author info, `jekyll-paginate` plugin).
- `_layouts/default.html` — outer HTML shell: includes `head.html`, a skip link, the header, `<main>{{ content }}</main>`, and `public/js/memories.js`. Post and page layouts get a header with an "All memories" back link; the homepage gets the Together/Chloe/Brian/About nav. Both have the light/dark toggle (`_includes/theme-toggle.html`).
- `_layouts/page.html` — for standalone pages (`layout: page` front-matter), e.g. `about.md`, `404.md`.
- `_layouts/post.html` — the video page: title cell + colour blocks, the video with its caption (content after `</video>`), Previous/Next within the same category (Previous = older, Next = newer), and "Keep exploring" (filled in the browser; `<noscript>` fallback = newest other post from each category).
- `_includes/head.html` — `<head>` contents: an inline script that applies the saved theme (`localStorage` key `memories-theme`) and adds the `js` class to `<html>`, Google Fonts (Archivo), `public/css/composition.css`, Open Graph meta tags (auto-derived poster image/description for posts by parsing content), favicon, RSS `<link>`, and the Simple Analytics script tag.
- `_includes/categories.html` — sets `all_cats` (Together, Chloe, Brian first, then any other categories alphabetically) and `cat_colors` (red, yellow, blue by position). `_includes/poster.html` extracts a post's `poster="..."` URL; `_includes/item.html` renders a poster + title card; `_includes/memories-data.html` writes every post as JSON (`#memories-data`) for the browser script.
- `index.html` (`layout: default`) — the homepage: hero (title, tagline, three floating photos, latest memory), then one grid per category, newest first, poster + title only. Spare grid cells are filled with colour blocks. On phones the categories become tabs.
- `_posts/` — one Markdown file per memory, named `YYYY-MM-DD-slug.md`. Post front-matter is minimal: `layout: post`, `title`, `categories` (a single category, currently one of `Brian`, `Chloe`, or `Together`). Body content starts with `<!--more-->` (the excerpt separator) followed by an embedded `<video>` (hosted on an external S3 bucket, `poster` attribute set to a matching thumbnail) and a short caption. Follow this exact pattern for new posts.
- `about.md`, `404.md` — standalone pages using `layout: page`.
- `atom.xml` — RSS/Atom feed template (`layout: null`), iterates `site.posts`.
- `public/css/composition.css` — the whole theme. Colours are CSS tokens on `:root`, redefined for dark mode under `prefers-color-scheme: dark` (unless `data-theme="light"`) and under `[data-theme="dark"]`. Dark mode grid lines are `#F4F1EA`. Keep corners square.
- `public/js/memories.js` — the only site JS: theme toggle, a random poster per category for the homepage's floating photos (no-JS fallback = newest poster per category), "Keep exploring" picks (mixes categories, skips the current video and its Previous/Next, favours videos not yet opened on this device via `localStorage` key `memories-watched`), and the phone category tabs.

**Adding a new post**: create `_posts/YYYY-MM-DD-descriptive-slug.md` with `layout: post`, a `title`, and a single `categories` value; keep the `<!--more-->` + `<video poster="...">` + caption structure used by existing posts unless the post has no video.

**Adding a new top-level page**: add a `.md` file with `layout: page` front-matter at the repo root. The nav links are hardcoded in `_layouts/default.html`, so add a link there if the page should appear in the nav.

### Standalone project pages (`projects/`)

Each subdirectory under `projects/` is an independent, self-contained static page — not part of the Jekyll build pipeline (no front-matter, no shared layout). Each is a single `index.html` with all CSS and JS inlined in `<style>`/`<script>` tags, using CSS custom properties for theming (including `prefers-color-scheme: dark` support) and no external JS frameworks or build tooling. They're linked to from the main site only if explicitly referenced elsewhere; treat each project folder as isolated — changes to one must not assume anything about the Jekyll layouts/includes above.

- `projects/ai-stack-map/index.html` — "The AI Stack" interdependence map, a dark-themed data-viz single-pager.
- `projects/tour-de-france-2026/` — a Tour de France 2026 stage tracker (`index.html` plus its own favicons). This one maintains a `CHANGELOG.md` recording notable changes (added/changed/fixed/known limitations) — update it when making non-trivial changes to this project, following its existing format.

When editing a project page, keep everything self-contained in that one `index.html` (no new external dependencies) unless the project already pulls in something like Google Fonts.
