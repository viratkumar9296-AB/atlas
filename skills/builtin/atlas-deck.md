---
name: atlas-deck
description: REQUIRED before make_presentation. Slide spec for Atlas's PowerPoint engine and the rules for premium, professional decks.
---
# Atlas Decks — spec and craft

make_presentation builds a real .pptx (16:9) on the phone and shows a preview in chat.

## Brief
Find: audience, goal (pitch, report, lesson, proposal), length, tone, brand colours. Research facts with web_search + fetch_url and use real numbers with sources (put sources in `notes`). Default length 8–12 slides.

## Spec
`make_presentation({title, theme, slides})`
- theme (optional): `{bg:'F6F5F1', ink:'151515', muted:'6B675C', accent:'334EE8', line:'E8E2D4', font:'Arial'}` — hex without #. Change accent/bg to match a brand; keep one accent.
- slides: array of objects with a `layout`:
  - `title`: {kicker, title, subtitle}
  - `section`: {number:'02', title}
  - `bullets`: {kicker, title, bullets:[3–5 short lines]}
  - `stat`: {kicker, stat:'72%', label}
  - `quote`: {quote, by}
  - `two-col`: {kicker, title, left:{heading, body}, right:{heading, body}}
  - `image`: {kicker, title, image:'https://direct-image-url', caption}
  - `closing`: {kicker, title, subtitle}
  Every slide may have `brand` (small top-left label, e.g. company name) and `notes` (speaker notes / sources).
- Wrap 1–2 key words of a title in *asterisks* to colour them with the accent.

## Rules
- One idea per slide. Titles ≤ 8 words, written as the takeaway ("Costs fell 30% in Q3", not "Costs").
- ≤ 30 words of body per slide; bullets ≤ 10 words each, max 5.
- Flow: title → (agenda or problem) → sections with stat/two-col/bullets mix → closing with the ask/next step.
- Vary layouts; never 5 bullet slides in a row. Use a stat slide for the single most striking number.
- No filler ("Thank you!" alone is weak — put the CTA/contact on the closing slide).
- After it's made, tell the user in one line and offer one change.
