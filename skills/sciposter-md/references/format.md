# Poster format

A poster is one Markdown file: front matter, a `# Title`, then `##` sections. The JSON Schema for the front matter is in [../schema.json](../schema.json).

## Front matter

The lines between the two `---` marks. Lists use `- item` lines.

| Key | Holds |
| --- | --- |
| `title` | The title. A `# Title` line does the same. 200 characters at most. |
| `subtitle` | One line under the title. |
| `authors` | A list. Write the name, then affiliation numbers in brackets: `Mira Okafor [1, 2]`. 24 authors at most. |
| `affiliations` | A list, numbered from 1 in the order written. |
| `theme` | `cobalt`, `journal`, `midnight`, `field` or `press`. Default `cobalt`. See [themes.md](themes.md). |
| `size` | `a0`, `a0-landscape`, `a1`, `a1-landscape`, `36x48` or `48x36`. Default `a0`. |
| `columns` | `2`, `3`, `4` or `auto`. Auto gives 3 on portrait and 4 on landscape. |
| `lang` | A language tag, default `en`. `ar`, `he`, `fa` and `ur` set the poster right to left. |
| `link` | A full `https://` address. It prints as a QR code. 213 bytes at most. |
| `link_label` | The words next to the QR code, such as "Read the paper". |
| `contact` | An email or handle. |
| `venue` | The meeting and poster number, printed in the footer. |
| `note` | A footer line, such as "Fictional example". |
| `summary` | One sentence in a band under the title. |
| `logo` | An image file for the title band. |

Any other key is an error.

## Body

- `# Title` once. Each `## Heading` starts a section.
- Paragraphs, `-` bullet lists and `1.` numbered lists. Start a list item with `**Word**` to bold a lead word.
- `### Heading` inside a section makes a small heading.
- `**bold**`, `*italic*`, `` `code` ``, `^sup^` and `~sub~` work inline.
- A line `<!-- column -->` forces the next block into a new column.

## Figures

```markdown
![**Fig. 1.** What the figure shows.](figures/plot.png)
```

The text in the brackets is the caption. The path is relative to the Markdown file. PNG, JPEG, SVG, GIF and WebP are embedded in the HTML. Give every figure a caption.

## Tables

```markdown
| Method | Recall | Time (s) |
|---|---:|---:|
| Baseline | 0.71 | 6.9 |
| Ours | 0.84 | 2.1 |
```

A colon in the separator row aligns a column: `---:` right, `:---:` centre.

## Charts

A `chart` block turns a small table into a bar, line or scatter chart, drawn as SVG.

````markdown
```chart line
title: nDCG against documents retrieved
x: Documents retrieved
y: nDCG
caption: **Fig. 2.** Higher is better.
| k | Ours | Baseline |
| 10 | 0.70 | 0.60 |
| 50 | 0.76 | 0.65 |
```
````

- The first word after `chart` is the type: `bar`, `line` or `scatter`.
- The first column holds the labels (the x values for scatter). Every other column is a series of numbers, up to 4.
- Up to 24 rows. A poster chart shows a few points.
- Optional lines: `title`, `x`, `y`, `caption`.

## Key findings

A line that starts with `>` becomes a callout. Use it for the one result a reader must keep.

```markdown
> The moss wall cooled the air by about two degrees at noon.
```

## Sizes and fit

The text scales to fill the page. Body text stays between 24 and 46 pt at A0 (other sizes scale with the short side). `validate` warns when the content is too long for the size. Cut words, drop a figure, use more columns or pick a larger size.

## The handout

`handout` renders the same file as one A4 portrait page in two columns. Charts and figures come along. `validate` warns when the handout would not fit.
