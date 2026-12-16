# Permanent Project Instructions

## Project
Dhaba QR Menu & WhatsApp Ordering System — a static restaurant menu and order handoff application.

## Required stack and boundaries
- Use HTML5, CSS3, and browser-native vanilla JavaScript.
- Menu source of truth is CSV in `public/data/menu.csv`.
- Use WhatsApp Click-to-Chat; customer manually reviews and sends the message.
- Static hosting only. Never add a backend, database, admin panel, authentication, order storage, or payment gateway.
- Keep implementation simple, accessible, responsive, and maintainable. Avoid frameworks and build tooling.

## Functional requirements
- Load and parse menu CSV dynamically; provide categories, search, image, price, and add-to-cart.
- Cart supports quantity changes/removal and accurate subtotals and total.
- Read `table` with `URLSearchParams`; validate against the configured table format (two digits, 01–99). A missing/invalid table must prevent order handoff and clearly request a valid QR table URL.
- Every WhatsApp message includes restaurant name, validated table, item names, quantities, line subtotals, and grand total.
- Use `https://wa.me/` Click-to-Chat with encoded message. Do not auto-send or persist orders.
- Keep the restaurant name and WhatsApp destination configurable in `app.js`.

## Development practices
- Work only in this repository.
- Update README when behavior or setup changes.
- After each major phase run the available verification (syntax checks and/or browser/manual checks); fix errors before moving on.
- Do not claim checks that were not performed. No test framework/build system unless explicitly needed.

