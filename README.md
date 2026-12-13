# Year in Review template

A print-ready template that an AI coding assistant (Claude, GPT or similar) fills with your text, numbers and photos.

## Start here
1. Install Node.js 20 or newer from nodejs.org.
2. On GitHub, choose **Code > Download ZIP** and unzip it. No GitHub account is needed.
3. Open a terminal in that folder and run `npm ci`, then `npm test`. In Windows PowerShell, type `npm.cmd` in place of `npm`. The test should end with ALL PASSED.
4. Name your principles: `node scripts/yir.mjs principle 1 "Name"`, and so on up to 6.

**Keep your filled-in copy private.** Once it has real names, numbers or photos in it, do not upload it to a public repository.

All numbers, dates and countries in this template are made up.

## Commands
    npm run setup     # once; needs Node 20+. Works on Windows, Mac and Linux
                      # Already have Edge or Chrome, or the browser download is blocked? Use: npm ci
    npm test          # check that everything works on this computer; your content is not touched
    npm run draft     # letter size report and placemat, in output/
    npm run large     # the same two at 11 x 17
    npm run final     # both sizes, but stops if anything is unfinished
    node scripts/yir.mjs help # the helper the AI uses to fill in content
    npm run new -- partners   # start a new page

Give the assistant your information and photos, then say: **"Follow AGENTS.md and fill in the year in review."**

**To change something, see [HOW-TO-ASK.md](HOW-TO-ASK.md)** for what to say.

It builds two products from the same numbers:

| | Letter (8.5 x 11) | 11 x 17 |
|---|---|---|
| Report | `output/year-in-review-letter.pdf` | `output/year-in-review-11x17.pdf` |
| Placemat, the year on one page | `output/placemat-letter.pdf` | `output/placemat-11x17.pdf` |

| Report page | What it shows | Letter size |
|---|---|---|
| Contents | Theme of the year, with automatic page numbers | 1 page |
| Operations | Every operation by date, plus photos of the most impactful | 2 pages |
| Correspondence and operations | Messages sent per week over operations running at once | 1 page, landscape |
| Principles 1 to 4 | A headline number, supporting numbers and the story | 1 page each |
| Map | Countries in our correspondence | 1 page, landscape |
| About | Full-page photo, and team names by section | 2 pages |

Also available, but not in the report now: Overview and Finances.

There is no printer bleed. `content/report.json` sets which pages are included and their order. To add or redesign pages, see `EXTENDING.md`.

Map shapes: Natural Earth (public domain), via world-atlas.
