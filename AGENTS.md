# Filling in the Year in Review

You are filling a fixed print template with the user's content. **Use the helper for every change. Do not edit JSON, HTML, CSS or scripts by hand, and do not build charts, tables or pages yourself.**

    node scripts/yir.mjs help

Run it from this folder; every command below goes after `node scripts/yir.mjs`. This form works the same on Windows, Mac and Linux. Do not use `npm run yir --` in PowerShell, which can drop options.

It tries each change on the real pages (letter and 11x17) before saving it, which takes a few seconds. `NOT CHANGED` means nothing was saved: read the reason, fix the input, and run it again. Never work around it. `undo` takes back the last change.

| The user wants to | Run |
|---|---|
| Know what is left | `status` |
| Name the principles | `principle 1 "Name"` |
| Change some wording | `find "words they quoted"`, then `set <file> <path> "new words"` |
| Change a number | `metric page-visits 48211 --source "Site analytics, Dec 31"` |
| Add, drop or enlarge a number | `metric add ... --to principle-1`, `metric remove <id>`, `metric lead <id>` |
| Fix one country | `country "Kenya" 24` |
| Add, change or remove a chart | `chart months`, `chart parts`, `chart continents`, `chart remove` |
| Add, replace, crop or remove a photo | `photo set`, `photo crop`, `photo remove`; places are in `photo list` |
| Change an operation | `operation edit 4 --end 2026-06-30`; numbers are in `operation list` |
| Change which operations have photos | `operation feature 7 --instead-of 3 --title "..." --result "..."` |
| Add or remove a person | `person add "Security" "Full Name"`, `person remove "Full Name"` |
| Leave out or bring back a page | `page hide principle-3`, `page show principle-3 --after principle-2` |
| Load a whole list | `import countries file.csv` (also `activity`, `operations`, `team`). Replaces the whole list |
| Change the color or fonts | `theme color "#1f5f3f"`, `theme heading <font>` |
| Make many changes | Put one command per line in a file outside this folder, then `batch <file>`. All are saved or none |
| See the result | `preview principle-1`, then **open the PNG it names and look at it** |
| Finish | `check` |

After any photo or wording change, preview that page and look at it: the helper can tell that a photo is sharp, not that a face is cut off. Tell the user what changed and which page to look at. Operation numbers shift when operations are added, removed or redated, so run `operation list` again before using one.

Margins, sizes, spacing and chart drawing have no setting on purpose. If the user asks to move or resize something, say it is a design change, and follow `EXTENDING.md` only if they want it.

If the helper says the pages could not be drawn, the browser is missing or blocked: run `npm run setup` (Edge or Chrome is used if its download is blocked), or ask the user to allow running outside the sandbox.

On Windows:
- Put text that contains double quotes in a `batch` file instead of on the command line. PowerShell can mangle it.
- Close the PDFs before building. Acrobat locks open files.
- HEIC photos must be saved as JPG first.
- Excel may rewrite dates as 1/5/2026 when it opens a CSV. Imports need 2026-01-05.

## Rules for every page
- Use only facts and numbers the user gave you. **Never invent or estimate** a name, date, place, number, result, quote or photo credit. Ask for what is missing.
- Replace every `[bracketed]` placeholder. Sample numbers are tracked; entering real ones with `metric` or `import` clears them.
- Never use a generated or stock photo as if it were real. Match a photo to an operation only when the user or the filename makes it certain.
- Every page stands alone. If content does not fit, cut or combine it (ask the user which). Never shrink the design or continue onto another page.
- Never type totals, percentages, rankings or legends by hand where the script calculates them.
- `templates/` and `scripts/` are the design. Edit them only if the user asks for a design change or a new page; then read `EXTENDING.md`.

## Two products, one set of numbers
`npm run draft` builds `output/year-in-review-letter.pdf` (the report) and `output/placemat-letter.pdf` (the year on one landscape page). These letter versions are the main products: **when the user asks to see or open the report, open only these two.** `npm run large` builds 11x17 versions of both from the same content; run it only if the user asks for 11x17. All are for internal staff. Both read the same files:

| File | Holds | Used by |
|---|---|---|
| `content/metrics.json` | Every headline number | Pillar pages, placemat |
| `content/activity.json` | Messages sent per day | Correspondence chart, placemat |
| `content/operations.json` | Operations and dates | Operations page, chart shading, placemat |
| `content/map.json` | Email chains per country | Map, placemat |

Enter a number once, in its file. Never retype it on a page.

**`metrics.json`**: each metric has an id, `label`, `value` (plain number), and optional `team`, `prefix`, `suffix`, `decimals`. `source` is not printed; fill it in so the number can be checked. A metric with `"from"` is counted from another file, so do not give it a value. `"suggested": true` marks a metric the user has not confirmed they can supply: ask, then enter it with `metric`, or run `metric remove`. Do not put names of individuals in metrics.

**`activity.json`**: `sent` has one entry per day, `"2026-01-05": 212`. Load it with `import activity`, never by hand. Days left out count as zero. `through` is the last day covered; the line stops at the last full week. Count each message once, even when it is in several inboxes.

## Steps
1. Run `status`, then ask the user for what is missing. Set `year` and `reportName` with `set report ...`.
2. Import the CSVs and enter the metrics. Then write the text with `set`.
3. Run `preview`, then open the PNGs in `output/pages-letter/` and look at every page.
4. Run `check`. Fix what it lists and repeat until it passes. It builds the final letter and 11x17 PDFs.
5. Check every sentence against its source: the right person or team did it, in the right place. Do not print file names, or say how something was counted unless the user said so. Tell the user which sources disagreed and which one you used.
6. Read every story and summary against the numbers. The helper cannot tell whether a number or sentence is true.
7. Before any PDF is shared, remind the user to have security review it as a whole: operation dates, countries, travel and access counts together can reveal more than each does alone.

If `check` says design files changed, undo your change. Run `lock --user-approved` only after the user asked for that design change and saw the result.

Photos: JPG, PNG, WebP or (on a Mac) HEIC. `photo set` copies the file in, fixes rotation, shrinks very large files, removes hidden data such as GPS location, and refuses photos that would print blurry. Use the original file. `--crop top` keeps the top; `"50% 20%"` is across, then down. `--alt` describes what is in the photo: look at the photo first, and do not name anyone the user has not named.

## Front page (`content/contents.json`, one page)
- Cover and contents in one. Do not add a separate title page: it would stop the operations pages from facing each other.
- `layout`: `cover` (logo, theme on a band of color, contents below), `plain`, or `words` to scatter the `words` list across the page behind the text. Placement is automatic.
- `title` is the theme of the year, up to about 25 characters. Ask the user for it, or offer three and let them choose.
- Each entry has a `title` and a `page`, which is the page's name in `content/report.json`. **The page number is filled in automatically; never type it.** Use `"pageNumber": 12` only for a page made outside this template.
- `items` indents entries under a heading. Up to 26 rows in all.
- Entry titles should match the headings on the pages. The final build stops if a page is missing from the contents.
- Logo: `photo set logo <file>` puts it on the front page and the placemat. A PNG with a clear background, in color, is best. Both have a white background, so a white logo is refused. With no logo, the front page prints `organization` as text.
- `{year}` is filled in automatically.

## Operations (`content/operations.json`, two pages)
- Left page: every operation with its dates and a calendar chart. Right page: photos of the 6 most impactful.
- 6 to 18 operations, in any order: the script sorts by start date and numbers them. Photo numbers match the list.
- `date` is the start, as YYYY-MM-DD. `endDate` is a date, `"ongoing"`, or the same day as `date` for a one-day operation. Every operation needs one. Do not assume an operation is ongoing because no end date was given; ask.
- The calendar bars are drawn by the script from `date` and `endDate`, to scale by day. To move or resize a bar, correct the dates; never edit the drawing. Operations under about a week show as a dot. A pointed end means the operation began before, or continues after, the report year.
- `"ongoing"` means still running at the end of the report year. Operations that began in an earlier year are fine if they were active in the report year and have an `endDate`.
- Add `highlight` to the 6 most impactful operations, `rank` 1 being the most impactful. Ask the user to confirm the ranking. Remove it from the rest.
- Length: intro 2-3 sentences; name and location about 40 characters together, summary 60, so each stays on one line; photo title 35, result 45.

## Correspondence and operations (`content/tempo.json`, two pages)
- Write only `title` and `summary`. The line, shading, operation markers and the three numbers below the chart are calculated.
- Say correspondence rose *while* or *as* operations ran. Never say an operation caused it.
- Shading counts only operations in `operations.json`. If the user ran more than are listed there, tell them the chart understates how many overlapped.

## Principles (`content/principle-1.json` to `principle-4.json`, one page each)
- The template ships with `[Principle 1]` to `[Principle 6]`. Ask the user for the real names, then run `principle 1 "Name"` for each. It changes the page, the contents and the placemat together. 1 to 4 have pages; 5 and 6 appear only as words around the placemat. The file names stay the same.
- When the user names a principle, find its page with `find "Name"`.
- `hero` is the metric printed large; `supporting` lists 1 to 6 more. Both use ids from `metrics.json`.
- `story`: use only facts the user gave. Aim for this many characters in all:

| The page has | Up to 3 supporting numbers | 4 or more |
|---|---|---|
| Photo and chart | 400 to 450, two paragraphs | 250 to 300, one paragraph |
| Chart, no photo (the chart goes full width) | 500 to 700, two paragraphs | 450 to 550, two paragraphs |
| Photo, no chart | 800 to 1,000 | 600 to 800 |

- `preview` says when a page has blank space and about how much text would fill it. Look for more facts in what the user gave. **If there are none, ask. Never pad or invent to fill space.**
- `chart`: `months` (January first; leave off months that have not happened) or `parts` (2 to 7, such as visits by tool, with an "All others" part if needed) breaks down one metric and must add up to it. `continents` is counted from the country list; a chain that mentions two countries counts once for each. Change the chart whenever you change its metric. If the user has no breakdown, ask, or run `chart remove <page>`.
- With no photo, run `photo remove <page>`, and keep or add a chart. A page with neither is mostly blank.

## Placemat (`content/placemat.json`, its own PDF)
- `title` should match the contents page. `summary`: one or two sentences.
- `words` run around the edge. `pillars` sets which metrics go in each of the four cards: one `hero`, up to 6 `supporting`.
- Keep metrics in the same pillar as in the report.

## Map (`content/map.json`, two pages)
- Shows **email chains mentioning each country**, not operations. Do not describe it as where the organization operated.
- One row per country: `{ "country": "Kenya", "count": 24 }`. Count a chain once per country, however many times or inboxes it appears in, and leave out signatures and quoted replies.
- Check names that are also people, companies or US states: Georgia, Jordan, Chad, Turkey, Guinea.
- Leave out countries with none; they turn gray. Up to 74 rows.
- If you count from a list, show the user your tally before finishing. `showTotal` is off because one chain can mention several countries, so the counts do not add up to a total.
- Shading, legend, total, country count and labels are automatic.
- Optional on a row: `"code": "COD"` (3-letter ISO code if a name is not recognized; check you have the right Congo, Guinea or Niger), `"label": "DR Congo"` (shorter name on the map), `"onMap": false` (not a country, such as "At sea": listed and counted, not shaded).
- Optional for the page: `bins` such as `[1, 5, 10, 20]` (where each shade starts), `"listOrder": "count"` (busiest first), `summary`, `unit`, `legendTitle`.
- Somaliland is shaded with Somalia and Northern Cyprus with Cyprus; Kosovo is separate. Ask the user if that matters to them.

## Overview (`content/overview.json`, one page; not in the report now)
- `left.charts`: 1 to 3 rankings, up to 10 rows each. `right`: 1 or 2 breakdowns, up to 6 rows each. Rows are `{ "name": "Kenya", "value": 14.2 }`, with no symbols or commas in `value`.
- `prefix`, `suffix` and `decimals` format the values (`"$"`, `" million"`, `1`).
- The script sorts rows, draws bars and works out percentages. On the right, enter **counts, not percentages**, and include every category, because shares are of the rows listed. `"keepOrder": true` keeps your order.
- `note` can use `{count}`, `{total}`, `{share}` and `{year}`. `{share}` needs `overallTotal`, the figure for the whole organization.
- `icon`: `globe`, `pin`, `layers`, `people` or `chart`. Delete `photo` for no photo.

## Finances (`content/finances.json`, one page; not in the report now)
- Enter line items only, as `"values": [this year, last year]`. Subtotals, totals, percentages and the donut are calculated. Negative numbers print in parentheses.
- Copy figures from the user's financial statements. Do not derive or adjust them.
- If a published total differs from its rounded parts by a rounding difference, add `"reported": [this year, last year]` to that `total` or `subtotal`. Larger differences are an error to raise with the user, not to patch.
- `mustBalance` checks that the parts of a table have equal totals.
- `donut.table` is the table it draws (1 or 2). Delete `donut` if not wanted.
- `text` is a list of paragraphs; a list inside it prints as a), b), c). `footnote` on any row or heading is numbered automatically. `**bold**` works in text, notes and footnotes.

## About (`content/about.json`, two pages)
- Full-page photo on the left, names by section on the right. Use a tall photo at least 2000 px high with a calm area at the top left, where the caption sits.
- `sections` print in the order given. A member is `"Full Name"`, or `{ "name": "Full Name", "role": "Title" }` to print on its own line with the title. Names without a role run on, separated by commas.
- Copy names exactly as the user spelled them, accents included, and keep their order. Do not guess which section someone belongs in.
- The report is for internal staff. Confirm with the user that everyone listed, especially in Security, can be named in it.
- Text size adjusts to the number of names.
