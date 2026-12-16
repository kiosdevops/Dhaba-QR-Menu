# Development Roadmap and Acceptance Criteria

## Phase 1 — Project foundation
**Work:** Establish static folder structure, permanent instructions, roadmap, README, and configuration placeholders.
**Acceptance:** Correct workspace confirmed; repository contains project guidance and documented requirements; no prohibited infrastructure or dependencies.

## Phase 2 — Menu data and presentation
**Work:** Create CSV menu data and responsive semantic page/styles; dynamically load CSV and render categories, search, images, and prices.
**Acceptance:** CSV is the menu source; categories and search filter rendered menu; layout usable on narrow and wide screens; loading/error/empty states are visible.

## Phase 3 — Cart and table validation
**Work:** Add cart state, quantity controls, line subtotals, total, URL table parsing and validation.
**Acceptance:** Add/increment/decrement/remove work; all displayed totals recalculate; missing/malformed/out-of-range table blocks ordering with an actionable prompt; valid `?table=01` through `?table=04` are recognized.

## Phase 4 — WhatsApp handoff
**Work:** Format a complete order and open WhatsApp Click-to-Chat.
**Acceptance:** Message contains restaurant, table, every item, quantity, subtotal, grand total; URL encoding is correct; customer must manually send; empty cart cannot order.

## Phase 5 — Final verification and delivery
**Work:** Review accessibility/responsive behavior, run available checks, document static deployment and configuration.
**Acceptance:** Static files can be served from any static host; no server-side dependencies, database, storage, authentication, admin, or payment flow; README accurately describes setup, configuration, and checks.
