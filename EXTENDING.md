# Adding or changing pages

Pages are independent. Adding one never requires editing another design or the render script. Just add an entry for it in `content/contents.json` so it is listed.

## Add a page
    npm run new -- partners

This creates `templates/partners/` and `content/partners.json`, and adds `partners` to `content/report.json`. Then edit:

| File | Holds |
|---|---|
| `content/<name>.json` | All wording and numbers. `[brackets]` mark what must be replaced |
| `templates/<name>/template.mjs` | Checks on the content, and the HTML |
| `templates/<name>/styles.css` | Layout. Start each rule with `.<name>` |

Also list the page's fields and limits in `scripts/schema.mjs`. Anything not listed there is an error. When the user has approved the design, run `node scripts/yir.mjs lock --user-approved`.

`template.mjs` exports:

| Export | Purpose |
|---|---|
| `size` | `'page'` (8.5 x 11 in) or `'spread'` (two facing pages, 17 x 11 in). On letter paper a spread becomes two pages |
| `letter` (optional) | `true` if a spread also has a one-page landscape letter design. `html` gets `ctx.letter`, and returns `<main class="page wide">`. See `templates/tempo/` |
| `allVariants`, `variants(content)` | Every design option, and the one this content uses |
| `validate(content, errors, ctx)` | Push a plain-English message for anything that would print wrong |
| `unfinished(content)` | Messages that block only the final build |
| `html(content, variant, ctx)` | Returns one `<main>` |
| `layout()` | Runs in the browser; returns `{errors, notes}` for text that does not fit |

Use `templates/overview/` as the model for a single page and `templates/operations/` for a spread.

## Design rules
- Each page is self-contained: one page or one spread, never continued. Set a limit in `validate` and say what to cut.
- No wording, numbers or photos in `templates/`.
- Calculate anything that can be calculated.
- Use the colors in `templates/shared/base.css`. To recolor everything, use `node scripts/yir.mjs theme color "#hex"`; shades are worked out from the main color.
- Spreads start on an even page number so the halves face each other. The script warns if one does not.

## Use a design twice
In `content/report.json`, replace the name with an object:

    { "name": "staff-overview", "template": "overview", "content": "content/staff-overview.json" }

## Make a separate product
List a template under `standalone` in `content/report.json`, as the placemat is. It gets its own PDF in `output/` and no page number.

## Share data between pages
Export `uses = ['metrics']` from a template, then read `content/metrics.json` with `data('metrics')` from `ctx`. The final build waits until shared files are finished. `templates/shared/` has the metric lookup and the correspondence chart.
