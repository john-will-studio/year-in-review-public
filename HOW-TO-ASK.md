# How to change your year in review

Open this folder in your AI assistant and say what you want in plain words. You never need to open a file yourself. Change the parts in **bold** to suit.

The first time, say: "Run the setup, then tell me what is left to fill in."

## Words
| Need to edit | Say |
|---|---|
| Any sentence | "Change the sentence that starts **'We carried more'** to **'...'**" |
| The theme of the year | "Make the title **'Standing Together'** on the front page and the placemat." |
| A page's story | "Rewrite the **Principle 1** story using these facts: **...**" |
| The names of the principles | "Our principles are **Readiness, Reach, Craft, Trust**." Use these names in the requests below. |
| The words around the placemat | "Change **Principle 2** to **Reach** in the words around the placemat edge." |

## Numbers
| Need to edit | Say |
|---|---|
| A headline number | "Tickets serviced is **9,120**, from **Jira on Dec 31**." |
| A number's label | "Call it **'Support tickets closed'** instead of 'Tickets serviced'." |
| Add a number | "Add **212 radios issued** to **Principle 1**. It came from **the supply log**." |
| Remove a number | "Take **awards** off every page." |
| Which number is biggest | "Make **messages sent** the big number on **Principle 2**." |
| One country | "**Kenya** should be **24**." |
| All the countries | "Load the country counts from **countries.csv**." |
| Daily messages | "Load the daily messages from **messages.csv**." |

Change a number once and it updates everywhere. Totals, rankings, map colors, chart lines and page numbers work themselves out.

## Charts
| Need to edit | Say |
|---|---|
| A monthly chart (Principles 1 and 4) | "Tickets by month were **590, 610, 640 ...**, January first." |
| A chart of parts (Principle 3) | "Page visits by tool: **Tool A 15,200, Tool B 11,900, all others 6,100**." |
| Change what a chart shows | "On **Principle 4**, chart **people onboarded by month** instead." |
| Remove a chart | "Take the chart off the **Principle 3** page." |

A chart has to add up to its headline number, so if one changes, give both. The continent chart on Principle 2 is counted from the country list.

## Photos
| Need to edit | Say |
|---|---|
| See what is needed | "Which photos are missing?" |
| Add or replace a photo | "Use **team.jpg on my Desktop** for the **About** page." |
| A photo for an operation | "Use **flood.jpg on my Desktop** for **Harbor Relief**." |
| A head is cut off | "On the **About** photo, show more of the **top**." |
| Remove a photo | "Take the photo off the **Principle 2** page." |
| Caption or credit | "Caption the **Principle 1** photo **'...'**, photo by **...**" |
| The logo (front page and placemat) | "Use **logo.png on my Desktop** as our logo." |

Use the original photo, not a screenshot or one saved from a chat. On Windows, save iPhone HEIC photos as JPG first (open in Photos, then Save as). Hidden data such as location is removed from the copy used here.

## Operations
| Need to edit | Say |
|---|---|
| Dates | "**Harbor Relief** ended on **June 30**." or "... is still **ongoing**." |
| Add one | "Add an operation: **name, place, start date, end date, and one line on what happened**." |
| Remove one | "Remove **Harbor Relief**." |
| Which six have photos | "Feature **River Watch** instead of **Harbor Relief**. The result was **...**" |

The calendar bars, order and numbering follow the dates.

## People and pages
| Need to edit | Say |
|---|---|
| Add someone | "Add **Full Name** to **Security**." |
| Remove someone | "Remove **Full Name** from the About page." |
| Leave out a page | "Leave **Principle 3** out of the report." |
| Bring it back | "Put **Principle 3** back after **Principle 2**." |

## Look
| Need to edit | Say |
|---|---|
| The main color | "Change the blue to **#1f5f3f**." or "Show me this in **dark green**." |
| The front page style | "Try the front page **with the words** in the background." / "Show me the **plain** one." / "Go back to the **cover**." |
| Margins, sizes or layout | "I want a design change: **...** Show me before you lock it." |

Layout is locked so nothing shifts by accident. After you approve a design change, say: "I approve the new design. Lock it."

## Checking and finishing
| You want to | Say |
|---|---|
| See a page | "Show me the **Principle 1** page." |
| Undo | "Undo that." |
| Know what is left | "What is still missing?" |
| Make the final PDFs | "Run the final check and open the PDFs." |

Before you share it, compare each number with its source. The checks catch broken layouts and bad formats, not a believable wrong number. Then have security review the finished PDFs.

## Printing
| PDF | Paper | Setting |
|---|---|---|
| `year-in-review-letter.pdf` | Letter | Actual size, auto-rotate on |
| `placemat-letter.pdf` | Letter, landscape | **Fit to page**, so the printer does not clip the blue border |
| `year-in-review-11x17.pdf` | 11 x 17 (Tabloid) | Actual size, landscape |
| `placemat-11x17.pdf` | 11 x 17 (Tabloid) | Fit to page, landscape |

The PDFs are in the `output` folder. On Windows, close them before asking for a new build, because Acrobat locks open files.
