# Nailbiter: Claude Design Prompt

Copy everything between the two horizontal rules into a new Claude Design conversation, then upload the attachments listed at the bottom.

---

## Brief

Design a mobile-first, dark-themed web app called **Nailbiter**. It answers one question for sports fans: **"Which live game should I watch right now?"**

### Product context
On a busy night, a fan might have 6–15 games live at once across the NFL, NBA, NHL, college football and men's college basketball. Nailbiter ranks every live game by a **watchability score from 0 to 100** that combines three parts:
- **Closeness:** how close the score is, measured in sport-specific "possessions"
- **Lateness:** how far into the game it is (the end counts most)
- **Importance:** regular season, playoff or championship
- Plus a bonus for overtime

The user opens the site, sees the #1 game in a large "Watch this now" hero card, a ranked list below it, and a short reason for each score, then changes the channel. The site has no sign-up and no settings beyond a league filter. Data refreshes every 30 seconds and the cards animate into their new order.

It's a portfolio project. It should look polished enough that a hiring manager remembers it after 60 seconds.

### Target users
- **Primary:** sports fans watching TV with a phone in hand, often on the couch, sometimes in a dim room. They want a glanceable answer that works with one thumb, without reading.
- **Secondary:** recruiters visiting at random times, possibly when no games are live, who need to understand what the app does immediately.

### Brand tone and visual direction: "broadcast scoreboard"
- Inspired by the **feel** of TV score bugs and sports-broadcast graphics, without copying any network's branding, logos, fonts or layouts.
- **Dark only.** Near-black background with slightly lighter raised surfaces for cards. No light theme.
- **Bold, condensed, all-caps display type** for scores, ranks and team abbreviations. Use tabular numbers so digits don't shift when scores change. A clean, readable sans-serif for everything else. Only free fonts (e.g. Google Fonts): suggest a pairing.
- **One hot accent:** a heat scale from amber through orange to red for the watchability score. Everything else is neutral greys, so the heat color stands out. League badges can use small, muted identifying tints.
- Energetic but not loud: no gradients on everything, no glow overload, no stock sports photos.
- Copy tone is short and confident like a sportscaster, e.g. "Watch this now", "One-possession game", "Nothing live. Next up at 7:30 PM."

### Screens and states

Design at **390 × 844 (mobile)** first, then **1440 × 900 (desktop)**. On desktop, the hero card can sit next to or above a 2-column grid of cards.

1. **Main page: live rankings (default state)**
   - Header: Nailbiter wordmark, "How scores work" link, small "Updated 12s ago" indicator with a pulsing live dot.
   - **League filter chips** that scroll sideways and allow several selections: All · NFL · NBA · NHL · CFB · CBB, each with a live-game count (e.g. "NBA 4"). Show selected, unselected and focused states.
   - **Hero card (#1):** "Watch this now" label, league badge, both teams (logo, abbreviation, short name, record), large scores, period and clock ("Q4 · 2:14"), large watchability score with the heat meter, 2–4 reason chips ("One-possession game", "4th qtr · 2:14 left", "Playoff", "Overtime"), TV networks ("ESPN · ABC"), and an "Open on ESPN ↗" link.
   - **Ranked game cards (#2 onward):** a compact version of the hero. Rank number, league badge, two team rows with scores, period and clock, a status tag (LIVE / HALFTIME / END 2ND / OT), the score number plus a heat bar, a reason line, and networks.
   - Show realistic variety: a tied overtime NHL playoff game, a 2-point NBA 4th quarter, a 1st-quarter NFL game, a blowout college basketball game near the bottom with a low score, a halftime card.
   - **Footer:** "Data from ESPN's public, unofficial endpoints. Not affiliated with ESPN."

2. **Loading state:** skeleton hero plus 4 skeleton cards with a subtle shimmer (and a still version for reduced motion).

3. **No live games (empty state):** a friendly headline ("Nothing live right now"), the next scheduled game in the user's local time ("Next up: Lakers @ Celtics · 7:30 PM"), and a prominent **"Try demo mode"** button with a one-line explanation ("Replay a busy game night to see Nailbiter in action").

4. **Filtered empty state:** "No live NHL games," followed by "5 games live in other leagues" and a **"Show all"** button.

5. **Partial error:** the normal list with a small notice above it: "NHL scores unavailable right now. Showing the other leagues."

6. **Full error state:** "Couldn't load live scores," with **Retry** and "Try demo mode" buttons.

7. **Refresh-failed indicator:** the normal list stays visible, and the "Updated" indicator changes to a warning state ("Couldn't refresh, retrying…").

8. **Demo mode:** the normal list with a top banner: "Demo mode: replaying a saved game night" and an "Exit demo" link. Make the banner clearly different from live mode so no one mistakes it for real scores.

9. **"How scores work" dialog:** a modal or bottom sheet on mobile, and a centered dialog on desktop. Explain Closeness, Lateness, Importance and the overtime bonus in plain language, with simple visuals for each. Include one worked example ("Tied NFL playoff game, 1:00 left → 100 × 1.0 × 0.98 × 1.2 → capped at 100"), and a close button.

10. **Reorder moment:** show one frame (or a short annotated storyboard) of a card moving from #4 to #1 after a refresh, with a brief highlight on the card that moved.

### Components to define
Design these as reusable components with their variants:
- Wordmark / logo for "Nailbiter" (text-based; a small icon idea is a bonus)
- League badge (5 leagues)
- Filter chip (default, selected, focused, with count, and dimmed but still selectable when the count is 0)
- Team row (logo, abbreviation, name, record, score; winning side emphasized)
- **Heat meter** (0–100; number always visible; 4–5 heat steps; compact and hero sizes)
- Status tag (LIVE with pulse, HALFTIME, END OF PERIOD, OT)
- Reason chip
- Network label
- Game card (compact) and hero card
- Live "Updated" indicator (fresh, refreshing, failed)
- Banner (demo, partial error)
- Empty / error state block (icon, headline, body, primary and secondary buttons)
- Buttons (primary, secondary, text link) with hover, focus, active and disabled states
- Dialog / bottom sheet
- Skeleton card

Provide the **design tokens**: color palette with hex values (background, surfaces, borders, text levels, heat scale, league tints, semantic warning and error), type scale, spacing scale, corner radii and shadows, so they can be copied into Tailwind.

### Accessibility requirements (WCAG 2.1 AA)
- All text meets contrast of 4.5:1 or more (3:1 for large text and UI elements) **on the dark surfaces**. Check the heat colors against the card background as well.
- Never use color alone: the heat meter always shows the number, and status tags have text labels.
- Visible, high-contrast focus rings on every interactive element.
- Touch targets of at least 44 × 44 px. The filter chips and card links must be easy to tap one-handed.
- Score numbers use tabular figures and are readable at arm's length.
- A static version of every animated element for users with reduced motion turned on.
- Layout works at 320 px wide and at 200% text zoom without content being cut off.

### Deliverables
1. Mobile and desktop designs for screens 1–10.
2. A component sheet with all variants.
3. Design tokens (colors, type, spacing, radii) in a table.
4. Short notes on motion: the card-reorder animation, the live-dot pulse and the skeleton shimmer, with durations and easing.

---

## Attachments checklist (upload these with the prompt)

| ✔ | Attachment | Why it matters |
|---|---|---|
| ☐ | **[PRD.md](PRD.md)** | Gives Claude Design the full user stories, acceptance criteria and scoring model, so the screens and states match what will be built. |
| ☐ | **Sample `/api/games` JSON**, or a list of 8–10 realistic games (teams, scores, clock, league, playoff or not, networks) | Realistic data produces realistic mockups. You'll see right away whether long team names, overtime labels or 3-digit basketball scores break the layout. After Phase 1, use a real response from `/api/games?demo=1`. Before then, write the list by hand. |
| ☐ | **2–4 screenshots of TV score bugs or sports-broadcast graphics** that you like the feel of | Shows the "broadcast scoreboard" mood far better than words. Note in the chat that they're for **mood only** and the design shouldn't copy any network's branding. |
| ☐ | **1–2 screenshots of score apps you find cluttered or clean** (any score app), with a note on what you like or dislike | Sets the right information density for the cards. Tell it what to avoid as well as what to aim for. |
| ☐ | **A heat-scale or color reference** you like, or a hex value for the accent color | The heat meter is the signature element, so getting its colors right early saves rework. |
| ☐ | **Font preference**, if you have one (a Google Fonts link) | Otherwise it will suggest a pairing. Pin it down before Phase 3 so `next/font` setup is quick. |
| ☐ | **A sentence on device context**: "Used mostly on a phone, often in a dim room, while watching TV" | Supports the dark theme, large numbers and one-thumb choices. Already in the prompt, but worth repeating if the conversation goes long. |

**After the design is done:** export the design tokens table and the component sheet, and keep them open while you work through PLAN.md Phase 3.
