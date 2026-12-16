# Dhaba QR Menu & WhatsApp Ordering System

A frontend only restaurant menu that loads products from CSV and prepares a WhatsApp order draft. Customers review and manually send the order. There is no backend, database, authentication, admin panel, order storage, or payment gateway.

## Configure the restaurant

1. Edit `public/app.js`: set `RESTAURANT_NAME` to the restaurant’s approved public name and `WHATSAPP_NUMBER` to the receiving number in international digits only (8–15 digits, no `+`, spaces, or punctuation). The restaurant name is an explicit placeholder, and the WhatsApp number is empty by default. Replace both before public launch; the order action safely alerts and remains in-page if the number is not configured.
2. The configured restaurant name is applied to the header, footer, document title, and WhatsApp draft from `public/app.js`. Edit `public/index.html` description and visible tagline to match approved branding. Do not publish with placeholder branding.
3. Edit `public/data/menu.csv` to update dishes and prices. Keep columns `id,name,description,category,price,image,available`, use unique IDs and nonnegative numeric prices, and use `true`/`false` for availability. Quote fields containing commas or quotes.
4. Place local image files under `public/assets/images/` and use site-root-relative paths such as `assets/images/dish.svg` in the CSV.

## Local preview

CSV fetching requires HTTP. From the project root run `python -m http.server 8000 --directory public` and visit `http://localhost:8000/?table=01`.

## Netlify deployment

`netlify.toml` sets `public/` as the publish directory with no build command. Only files in `public/` are deployed; Playwright, Node dependencies, tests, and generated reports are kept outside that production directory. The menu CSV has a short cache lifetime so edits propagate promptly, while image assets are cached longer.

1. Connect this repository to a Netlify site, or manually upload the contents of `public/` using Netlify Drop.
2. For a Git-connected site, keep the base directory at the repository root; `netlify.toml` supplies the publish directory and empty build command.
3. After deployment, verify the live page, CSV response, image paths, valid and invalid table URLs, and WhatsApp draft generation before sharing QR codes.
4. Configure the real restaurant name and WhatsApp number before launch. This repository has not been deployed publicly.

Other static hosts can publish the contents of `public/` as their site root.

## Table-specific QR codes

After the production domain is known, generate each QR code from the complete URL, including a two-digit table number. Example for `https://your-site.example`:

- `https://your-site.example/?table=01`
- `https://your-site.example/?table=02`
- `https://your-site.example/?table=03`

Create one for each table, retaining the leading zero. Valid values range from `01` to `99`; missing or invalid values block ordering. Scan every printed QR code on a phone before installation.

## Automated browser tests

Install development dependencies and the Playwright Chromium browser, then run the suite:

```sh
npm ci
npx playwright install chromium
npm test
```

Tests start a temporary Python HTTP server on port 4173 serving `public/`, and create an HTML report in `playwright-report/`. View it with `npm run test:report`. WhatsApp handoff is intercepted; no message is sent. Playwright is development-only and is not part of the production site directory.

## Directory layout

- `public/` — only production static files: HTML, CSS, vanilla JS, favicon, CSV, and images.
- `tests/`, `playwright.config.js`, `package*.json` — development QA only.
- `netlify.toml` — Netlify static publish and cache settings.

## Responsive behavior

The layout is optimized for 320px+ mobile, tablet, and desktop widths. Category chips and cart quantity controls have touch-friendly minimum dimensions; the tablet cart follows the menu in page flow to avoid covering menu cards. Playwright checks 320, 375, 390, 430, 768, 820, 1024, and 1366px Chromium viewports, including overflow, filtering, cart actions, table visibility, and touch target size.


## First deployment checklist

Before you publish:

- [ ] Set the approved restaurant name in `public/app.js` and update page tagline/description in `public/index.html`.
- [ ] Set the restaurant WhatsApp destination in international digits only in `public/app.js`; do not leave the number blank if you intend to accept orders.
- [ ] Review `public/data/menu.csv` prices, availability, and image paths.
- [ ] Run `npm test` and confirm the Playwright suite passes.
- [ ] Confirm the Netlify publish directory is `public` and there is no build command.
- [ ] After publishing, verify the site and generate table-specific QR codes from the live domain.

### Publish with GitHub

1. Push this repository to a GitHub repository you control.
2. In Netlify, choose **Add new project** / **Import an existing project**, then select the GitHub repository (sign-in and account authorization are performed by you in Netlify).
3. Keep the repository root as the base directory. Use `public` as the publish directory and leave the build command empty. `netlify.toml` already sets these values.
4. Start the deploy from Netlify. The published site root is the contents of this repository’s `public/` directory. Future pushes trigger deploys according to the Netlify project settings.

### Publish by manual folder upload

1. In Netlify, open Netlify Drop or the manual deploy area for a site.
2. Drag the **contents of `D:\Downloads\Dhaba-QR-Menu\public\`** into the upload target (or choose the `public` folder if the UI accepts a folder directly). The uploaded site root must contain `index.html`, `app.js`, `styles.css`, `favicon.svg`, `data/`, and `assets/` directly. Do not upload the repository root or its `public` parent directory as a nested folder.
3. Wait for Netlify to finish the manual deploy and note the assigned site URL. Manual deploys must be repeated when the published files change.

### Verify the hosted site

1. Open `https://<your-netlify-site>/` and confirm branding, menu, CSV, and local dish images load.
2. Open `https://<your-netlify-site>/?table=01`, `?table=02`, and `?table=05`; each should show the matching table badge. Check a missing or invalid table as well; ordering should be blocked.
3. Add items and verify quantities and totals. Click the order button only after configuring the real restaurant number; verify the WhatsApp draft has the intended table and items. The customer must manually send it.
4. Create QR codes from the exact deployed URL plus each table query, for example `https://<your-netlify-site>/?table=01`. Scan every printed QR with a phone and confirm its table number before placing it.
5. Do not distribute codes or accept orders until the restaurant name, WhatsApp destination, menu, and prices have been reviewed.
