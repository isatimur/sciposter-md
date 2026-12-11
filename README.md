# sciposter-md

[![CI](https://github.com/isatimur/sciposter-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/sciposter-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/sciposter-md)](https://github.com/isatimur/sciposter-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-0a3fd6)](https://isatimur.github.io/sciposter-md/)

Give your agent your paper, get a print-ready conference poster.

![An A0 landscape poster in the cobalt theme: a blue title band, four columns, a figure, a chart, a table, a callout and a QR code](site/shots/hero.jpg)

sciposter-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/sciposter-md/

## What it does

- Turns a paper into a short Markdown file, and the Markdown into one print-ready HTML poster.
- Prints at A0 or A1 (portrait or landscape), 36 x 48 inch or 48 x 36 inch, in 2, 3 or 4 columns.
- Fits the text to the page. Body text stays at 24 pt or more at A0. `validate` warns when the content is too long.
- Draws bar, line and scatter charts from small data tables, as SVG. Embeds your figure files. Sets key findings as callouts. Adds a QR code for your link.
- Renders an A4 handout from the same file.
- Ships five themes, each with its own type and layout.
- Escapes all user text, and sets right-to-left posters for Arabic, Hebrew, Persian and Urdu.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/sciposter-md
/plugin install sciposter-md@sciposter-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/sciposter-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/sciposter-md render poster.md --size a0 --out poster.html
```

## Ask your agent

> Make an A0 landscape poster from my paper. Use four columns and put the QR code on the project page.

The skill will:

1. Ask for what is missing: authors, results, figures, a link and the paper size.
2. Write `poster.md` next to your paper.
3. Validate it and fix every problem it finds.
4. Show three themes side by side, so you can pick one.
5. Render the poster and open it for you to print.

The skill never invents results, numbers or citations.

## A poster file

````markdown
---
theme: cobalt
size: a0-landscape
columns: 4
authors:
  - Jonah Whitlock [1]
  - Priya Ansah [1, 2]
affiliations:
  - Hallway Aerodynamics Club (invented)
  - Folded Flight Lab (invented)
link: https://example.com/paper-gliders
---

# How wide should a paper glider be?

## Results

```chart line
x: Wing ratio
y: Distance (m)
| Ratio | Distance |
| 1.0 | 8.1 |
| 1.6 | 10.6 |
```

> Wider wings flew further, until the paper began to flutter.
````

The full format is in [skills/sciposter-md/references/format.md](skills/sciposter-md/references/format.md).

## Themes

| | |
| --- | --- |
| ![Cobalt theme](site/shots/theme-cobalt.jpg) **cobalt**: Swiss white and cobalt, Geist | ![Journal theme](site/shots/theme-journal.jpg) **journal**: ivory paper, oxblood rules, Source Serif |
| ![Midnight theme](site/shots/theme-midnight.jpg) **midnight**: ink-blue ground, amber labels | ![Field theme](site/shots/theme-field.jpg) **field**: warm paper, forest green, Fraunces |
| ![Press theme](site/shots/theme-press.jpg) **press**: black masthead, vermilion strip | |

More in [skills/sciposter-md/references/themes.md](skills/sciposter-md/references/themes.md). The five examples in [examples/](examples/) are fictional: every lab, author and result is invented.

## Use the CLI

From a clone, run `node cli/sciposter-md.mjs <command>`.

```text
sciposter-md validate <poster.md> [--size <id>] [--columns 2|3|4]
sciposter-md render   <poster.md> [--theme <id>] [--size <id>] [--columns 2|3|4] [--out poster.html]
sciposter-md handout  <poster.md> [--theme <id>] [--out poster-handout.html]
sciposter-md preview  <poster.md> [--themes a,b,c|all] [--out poster-previews.html]
sciposter-md pdf      <poster.html> [--out poster.pdf]    # only when Playwright is installed
sciposter-md themes
```

Sizes: `a0`, `a0-landscape`, `a1`, `a1-landscape`, `36x48`, `48x36`. The JSON Schema for the front matter is in [schema/sciposter-md.schema.json](schema/sciposter-md.schema.json).

## Develop

Run `npm install` once. It fetches [skill-kit](https://github.com/isatimur/skill-kit), which runs the checks below.

```bash
npm test             # engine, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x size x columns prints on one page (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
