# ProofVault — design plan

## Ground
- **Subject:** proof of purchase: receipts, invoices, return windows, warranties.
- **Who:** anyone who buys clothes, electronics and appliances and has lost a receipt or missed a return by a day. EU-first (EUR, 2-year warranty default).
- **Core action:** capture a receipt (photo + 5 fields) and later act on a deadline ("Mark as returned", "Share proof").
- **Moment of use:** standing at a till or by a bin of packaging, one hand, a few seconds; later in a shop, showing proof to a clerk.

## Directions considered
1. **Audit ledger** — slate paper, white cards, charcoal ink, semantic emerald/amber/crimson; SF Pro with SF Mono for money and dates. List of countdown cards. ← picked (the user asked for exactly this high-trust utility look).
2. Thermal paper slips — zig-zag receipt cards, mono everywhere. Lost: charming but noisy at a glance; urgency must read first.
3. Steel vault dark — graphite + brass. Lost: user asked for off-white/slate.

## Palette (tokens in src/global.css)
| Name | Light | Dark | Token |
|---|---|---|---|
| Slate paper | #F4F5F7 | #0E1013 | --background |
| Card white | #FFFFFF | #171A1F | --surface |
| Charcoal ink | #1B1F24 | #ECEEF1 | --foreground, --accent |
| Hairline | #E2E5EA | #2A2F36 | --border |
| Emerald (safe) | #0E9F6E | #34C38F | --success |
| Amber (≤7 days) | #D98A06 | #F2A93B | --warning |
| Crimson (≤48h) | #D6293E | #F0566A | --danger |

Accent is the ink itself: primary buttons are charcoal slabs, so the only colour on screen is the urgency colour.

## Type voice
SF Pro for UI; **SF Mono (tabular)** for every amount, date and day count, so money reads like a printed receipt. Big countdown numerals ("2d") on urgent cards.

## Imagery
The user's own receipt photos. With no photo, a drawn **receipt slip** (white paper, mono lines, dashed rules, zig-zag bottom) generated from the receipt's data — never a grey box.

## Shell
```
┌──────────────────────────────┐
│ ProofVault             [ + ] │  large title, ink "+" slab
│ [ search merchant or item  ] │
│ [ Active | Returned/Archived]│
│  …scrolls under the tab bar… │
├──────────────────────────────┤
│  ◉ Countdown      ⚙ Settings │  native glass tabs
└──────────────────────────────┘
Stack over tabs: receipt/[id] (push), receipt/edit (modal sheet)
```

## Countdown (home) — two sketches
A (rejected): big "3 items · €509" stat header then list → default look #4.
B (kept):
```
Return windows closing soon
┌───────────────────────────┐
│ ZARA                 [2d] │ crimson badge
│ Wool blend coat           │
│ €89.90      closes Wed 9  │
│ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░     │ bar = window used
└───────────────────────────┘
Active warranties
│ ▢ Bosch · Heat pump dryer   22 mo │ ledger rows with ring of time left
```
Returned/Archived: same cards, muted, with a small stamp.

## Detail
Receipt image full-width (tap → zoom viewer) or the drawn slip; a mono metadata card (purchased, return closes, warranty until, total); actions: Mark as returned (ink slab), Share proof, Edit, Delete.

## Edit sheet
Two capture tiles (Take photo / Choose from library) → thumbnail; fields; pill groups for return window and warranty; Save receipt.

## Signature moment
**The RETURNED stamp.** Tap "Mark as returned": an emerald rubber stamp slams onto the receipt (scale 1.5→1, slight rotate, settle), success haptic. Reverses to "Restore to active".

## Motion dial
`standard`: tweens via src/lib/motion.ts; countdown bars draw in once on first focus.

## Unmistakable
A countdown feed that reads like an auditor's ledger: charcoal ink, mono money, and one urgent colour per card.

## Plan check
First sketch opened on a stat grid (default #4) — replaced by the urgent cards themselves. Accent is ink, not the starter magenta (#2). Seed data is real EU purchases (Zara coat, Sony headphones at MediaMarkt, Bosch dryer), not generic.
