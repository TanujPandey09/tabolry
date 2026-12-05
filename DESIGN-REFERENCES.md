# Tablory — Reference-Driven Design Audit (`DESIGN-REFERENCES.md`)

> Grounded in live Playwright screenshots captured at `1440×900` (`.visual-qa/refs/`) and Tablory baseline screenshots across 6 viewports (`1920×1080`, `1440×900`, `1280×800`, `768×1024`, `390×844`, `360×800` in `.visual-qa/before/`).

---

## 1. Inspected Reference Websites

### Hospitality & Restaurant Tech
- **Sunday** (`https://sundayapp.com/`) — Centered high-contrast display headline over generous white space, followed immediately by full-bleed hospitality photography cards pairing real restaurant table surfaces with physical QR stands and crisp mobile payment/menu UI. Zero playback chrome or explanatory meta-text.
- **me&u** (`https://www.meandu.com/`) — Warm alabaster/stone surface (`#F7F6F2` feel) split cleanly 50/50 with vibrant, authentic dining photography where diners are visibly enjoying food with a physical table QR disc on the table.
- **Square for Restaurants** (`https://squareup.com/us/en/restaurants`) — Editorial serif display headline, ultra-clean two-button CTA pair, and full-width authentic restaurant counter photography.
- **Toast POS** (`https://pos.toasttab.com/`) — Full-bleed warm dark kitchen photography with chef in motion, single crisp focal headline (`Built For Busy`), and restrained terracotta/orange brand accent.

### Design Engineering Benchmarks
- **Attio** (`https://attio.com/`) — Ultra-crisp typography hierarchy, tight negative tracking, minimal 1px borders, clean single-row navigation, and spacious centered product stage.
- **Linear** (`https://linear.app/`) — Restrained dark surface navigation, razor-sharp contrast, zero decorative clutter, purposeful motion without visible player chrome.
- **Stripe** (`https://stripe.com/`) — Editorial typographic scale, clear primary action, and high-craft interactive product storytelling.
- **Mercury** (`https://mercury.com/`) — Calm, atmospheric full-bleed hero framing with restrained glass/surface controls and unmistakable visual hierarchy.

---

## 2. Reference Mapping for Tablory
- **Hero:** Sunday + Square + me&u (authentic warm Indian restaurant photography + physical Table 4 QR stand + readable guest mobile menu, zero video-player chrome).
- **Typography & Spacing:** Attio + Mercury (clean `Plus Jakarta Sans` tight tracking, `1280px` container, generous breathing room, zero meta-clutter).
- **Connected Workflow:** Stripe + Linear (clean 4-stage Scan → Order → Prepare → Settle progression with smooth state transitions and zero debug/loop footers).
- **Authentication:** Mercury + Linear (full-bleed 42/58 split, borderless centered form, zero scroll on desktop).

---

## 3. Existing Tablory Visual Problems Observed in Baseline Screenshots
1. **Video-player chrome under the Hero & Workflow (`tablory-1440x900-fold.png`):** A prominent white control bar (`Pause`, `Replay`, `SCAN`, `"12-second loop · demo data only · pauses offscreen..."`) sits directly beneath the hero visual, breaking the hospitality illusion and making the hero feel like a developer demo widget rather than a commercial product.
2. **Broken/unloaded external Unsplash thumbnails on smaller viewports (`report.json`):** 2–3 external Unsplash food thumbnails failed to load within initial viewport paint at `768px`, `390px`, and `360px` (`brokenImages > 0`).
3. **Hero visual focal clarity:** Removing the bottom playback bar lets the warm Indian dining table, Table 4 QR stand, and interactive Spice Garden mobile menu command 100% of the above-the-fold visual weight cleanly on both desktop and mobile.


## Additional Reference Inspections (Intercom, Shopify, Raycast, Lightspeed)
- **Intercom (`intercom.com`)**: Clean editorial white canvas with sharp contrast between muted gray lead-in text and solid black focal phrases (`"A complete system for AI and human customer service"`), restrained dual CTAs (`Start free trial` + `View demo`), and crisp hairline dividers.
- **Shopify (`shopify.com`)**: Bold full-bleed dark editorial framing with dramatic contrast transitions between dark showcase bands and light product sections.
- **Raycast (`raycast.com`)**: Ultra-focused Obsidian/black band with high-impact centered display typography and zero visual clutter.
- **Lightspeed (`lightspeedhq.com`)**: Returned a Cloudflare security verification challenge in headless Playwright (`ref-lightspeed-1440.png`); documented honestly without bypassing.

## Section-by-Section Tablory Fixes Applied From Full-Page Visual Audit
1. **Connected Workflow (`WorkflowMotion`)**: Eliminated empty `"No open tickets"` / `"No running bill"` boxes on frame 1 so Kitchen and Counter are immediately populated and alive.
2. **Core Capabilities (`#capabilities`)**: Elevated onto a high-contrast **Obsidian (`#18181B`)** band to break up the all-light vertical rhythm (inspired by Shopify, Raycast, Square, and Linear).
3. **Easy Menu Setup (`PaperImportMotion`)**: Eliminated empty gray skeleton rows on frame 1 so all 4 extracted Indian dishes with Half/Full variants and Hindi toggle are immediately readable.
