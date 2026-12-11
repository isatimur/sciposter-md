# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-11

First release.

### Added

- Agent skill `sciposter-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing material, writes a poster in Markdown, validates it, shows theme previews and renders the poster.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `handout`, `preview`, `pdf` and `themes`.
- Print-ready HTML for A0 and A1 (portrait and landscape), 36 x 48 inch and 48 x 36 inch, in 2, 3 or 4 columns. The text scales within readable limits, and `validate` warns when the content is too long.
- Bar, line and scatter charts from small data tables, figures from image files, key-finding callouts and a QR code for a link.
- An A4 handout rendered from the same file.
- Five themes: `cobalt`, `journal`, `midnight`, `field` and `press`.
- Right-to-left posters for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/sciposter-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/sciposter-md/releases/tag/v0.1.0
