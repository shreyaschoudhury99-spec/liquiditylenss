# LiquidityLink

LiquidityLink is a vanilla JavaScript frontend with an Express/Postgres auth backend.

Do not open `index.html` directly for auth testing. Google, Microsoft, and email/password sign-in require the backend server.

## Run Locally

1. Install Node.js LTS.
2. Install dependencies:

```sh
npm install
```

3. Create and fill `.env`:

```sh
cp .env.example .env
```

4. Create/apply the Postgres schema:

```sh
createdb liquiditylink
psql "$DATABASE_URL" -f db/schema.sql
```

5. Start the app:

```sh
npm run dev
```

6. Open:

```text
http://localhost:4174
```

## Auth Setup

Read [AUTH_SETUP.md](AUTH_SETUP.md) for the exact Google/Microsoft OAuth, database, and environment variable steps.

To check setup status:

```sh
npm run check:auth
```

## Clover Setup

Add the Clover callback URL to your Clover developer app:

```text
http://localhost:4174/api/integrations/clover/callback
https://liquiditylens-f536.onrender.com/api/integrations/clover/callback
```

Then add `CLOVER_CLIENT_ID`, `CLOVER_CLIENT_SECRET`, and `CLOVER_ENV` to `.env` locally and to Render environment variables for production.

For the Clover private REST Clients flow, leave `CLOVER_USE_PKCE` and `CLOVER_USE_V2` unset or set both to `false`. Only set them to `true` for a newer Clover app that explicitly requires v2 OAuth/PKCE.

For sandbox REST Clients, do not override the Clover URLs unless you need to debug a Clover environment issue. The default sandbox authorize and token hosts are `https://apisandbox.dev.clover.com/oauth/authorize` and `https://apisandbox.dev.clover.com/oauth/token`; API calls use `https://apisandbox.dev.clover.com/v3`.

## Edit website text without Codex

Sign in using Google with the website owner email (the `DEMO_REQUEST_OWNER_EMAIL` environment variable, defaulting to `shreyaschoudhury23@gmail.com`). On the public website, click **Edit website** at the bottom. Click an outlined heading, paragraph, FAQ, footer text, or statistic; enter the replacement and click **Save changes**. Saves publish immediately to all visitors. Use **Restore original** to undo a field, and **Done editing** to leave edit mode.

Edits apply to matching text on the current page and are stored in Postgres, so they survive restarts and deployments. Edit other pages by navigating to them. The live Instagram count continues to come from the connected channel. Layout, images, link destinations, and interactive app data remain code-managed. The server requires a verified owner account for every write; workspace admins and other visitors cannot publish edits.

## Free public website hosting

The public marketing pages can deploy separately as a Render Static Site using `node scripts/build-public-site.mjs` and publish directory `dist-public`. Set `SKIP_INSTALL_DEPS=true`; the exporter uses only Node built-ins. Render's `RENDER_EXTERNAL_URL` supplies the canonical origin; `PUBLIC_SITE_URL` overrides it for a custom domain. `APP_ORIGIN` defaults to `https://liquiditylink-app.onrender.com`.

Add Render **Rewrite** rules for `/api/site-content`, `/api/live-statistics`, and `/api/demo-request`, each targeting the same path on `https://liquiditylens-f536.onrender.com`. This keeps public contact forms, live channel data, and saved website text connected to the original backend. Authentication and app links open the branded app gateway. Owner editing starts at `https://liquiditylink-app.onrender.com/?edit=1` and requires the verified website owner account; saved content appears on the public host when reloaded. Public HTML, styles, images, robots.txt, and sitemap remain available even while the backend sleeps. Forms and content refreshes can take longer when the backend must wake up.

Public routes export full HTML, so search engines can read the marketing content without JavaScript or the app database. Adding a new public route requires adding it to the shared app route/view map. The generator stops with an error if the app/template structure no longer supports a complete export.

Live public site: https://liquiditylink-public.onrender.com/

The backend redirects public marketing requests to this host and preserves `?edit=1` for its owner editing view. Its old sitemap redirects to the static sitemap. Set `PUBLIC_SITE_URL` on the app if moving the public host later. `/industries` now redirects to `/solutions`.

## Shopify verification and token renewal

Shopify sync uses the configured `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET` to request expiring offline tokens, save the access and refresh tokens encrypted, and renew access before expiry. If Shopify rejects an existing non-expiring token, the next sync attempts Shopify's documented offline-token exchange once, persists the new pair, and retries the import. Renewal is serialized with a database row lock. Revoked or expired refresh access requires **Connect Shopify** again. No additional Shopify scopes are requested by this migration.

A connection badge is not proof of a current import. Open **Connect Store**, choose Shopify, click **Sync now**, and confirm a new successful timestamp and order/sales/inventory counts. Then inspect **Inventory**, **Forecasts**, and **Advanced Analytics** against the source store. The sync reads Shopify only; it does not write stock, products, or orders to Shopify. Imported inventory writes use one database transaction, and failed required API reads do not silently become a successful empty import.

Current limits: manual sync; at most the first 250 products and 250 orders, without cursor pagination; standard Shopify order access normally covers the latest 60 days. Existing stored sales history is retained when a later sync sees a smaller recent-order window. Larger catalogs/history and new public app distribution need a separate GraphQL/pagination implementation and validation. A successful sync to the owner's store does not establish App Store approval or compatibility with every retailer.

Run token migration, refresh, failure, and credential handling tests with `npm run test:shopify`. No real store credentials are used in these tests.

## Contact inbox and policies

The marketing Contact and Book Demo pages share a three-choice enquiry flow, then collect the visitor's chosen email or U.S. phone contact plus explicit reply consent. The existing `/api/demo-request` rewrite is retained. Submissions are stored in `demo_requests` with `contact_method`, `contact_value`, `inquiry_answers` and consent metadata. `ensureSchema` adds these columns without deleting existing leads. Phone enquiries intentionally leave the legacy email field empty; no email address is invented.

The verified owner configured by `DEMO_REQUEST_OWNER_EMAIL` can open **Admin → Contact inbox**, page through responses and export the displayed page to CSV. Other authenticated users receive 403; unauthenticated users receive 401. Notification emails are optional, and a mail failure does not remove the stored enquiry. The endpoint never automatically calls/texts a phone contact or subscribes anyone to marketing.

Published policies: `/privacy`, `/cookies`, `/terms`, `/refunds`, `/accessibility`. Business: LiquidityLink, Texas, United States; U.S. businesses. Subscription payment, renewal, cancellation and refund terms are discussed and confirmed in writing before commitment/payment. Displayed monthly USD prices are Starter $19.99, Growth $49.99 and Professional $99.99.

## Public marketplace map

Leaflet 1.9.4 is vendored under `assets/vendor/leaflet` with its BSD-2-Clause license. Public searches use OSM source records and actual coordinates, with OpenStreetMap attribution. Sample transfers are a separately labeled mode. Lookup failures never generate public businesses or manual "matches". Store inventory is not inferred from public listings. Contact links are taken from source data; missing details remain unknown. Local notes stay in the current tab and are never sent to another business.

Location searches and limited fallback shop lookups use Photon with public OpenStreetMap source identities. Detailed tags/contact information use Overpass when available. `PHOTON_BASE_URL` can point to a managed/self-hosted instance and `OVERPASS_ENDPOINTS` configures the ordered Overpass endpoints. The public Photon demo permits **very occasional** searches only, has no availability guarantee, and is not a production SLA: https://github.com/komoot/photon#demo-server. Move to a suitable managed/self-hosted service before traffic exceeds that small pilot use. Searches are explicitly user-triggered, not autocomplete or bulk requests. Results are cached for ten minutes, identical in-flight requests are shared, and outbound place requests are paced at least 1.1 seconds apart. The in-process limiter assumes one app instance; use a shared limiter before scaling instances.

Overpass requests use IPv4 with normal TLS verification, compact named-shop queries, bounded timeouts, endpoint cooldowns and a current Private.coffee fallback (https://overpass.private.coffee/). A provider error does not trigger progressively larger repeated queries. A separate Photon lookup can return actual shops while Overpass is unavailable; the response explicitly labels the partial place-search results. Fallback records require a US shop classification, an OSM object ID, a name and valid point coordinates. Missing contact information stays unknown. No sample or inferred storefronts replace failed searches.

`MAP_TILE_URL` sets the public, OSM-compatible tile template sent to the browser (do not put a server-only secret in it). Default tiles: `https://tile.openstreetmap.org/{z}/{x}/{y}.png`. Honor the tile service policy, attribution, normal browser caching, accurate Referer and no bulk/prefetch/offline feature: https://operations.osmfoundation.org/policies/tiles/. The privacy page names Photon and Overpass and explains what search data goes to external services.

The first signed-in workspace entry asks for a starting preference and stores it locally per account. It never changes server authorization or workspace roles. Profile account settings can reopen the chooser.


## Branded app URL

The public website remains `https://liquiditylink-public.onrender.com`. All app navigation uses `https://liquiditylink-app.onrender.com`, including `/marketplace`, `/dashboard`, `/login`, and owner editing. The original backend service and database remain in place; do not delete or suspend them.

The Render Static Site `liquiditylink-app` publishes `app-gateway` using `node scripts/build-app-gateway.mjs`. A Render **Rewrite** from `/*` to `https://liquiditylens-f536.onrender.com/*` forwards app requests to the existing backend. Do not add an `index.html` to this directory: existing static files take precedence over Render rewrites. The gateway has no credentials, database, or duplicate backend process. API and app HTML responses carry `private, no-store`; the gateway robots file disallows indexing private app pages.

Backend settings:
- `APP_BASE_URL=https://liquiditylink-app.onrender.com` for Google sign-in, account emails and canonical URLs.
- `APP_CANONICAL_ORIGIN=https://liquiditylink-app.onrender.com` moves old browser app bookmarks to the branded origin while preserving the path, query and fragment.
- `INTEGRATION_CALLBACK_BASE_URL=https://liquiditylens-f536.onrender.com` retains existing Shopify, Clover and social provider registrations. If a provider returns to that legacy URL without its host-only session cookie, it redirects to the same app's branded `/callback/complete` handler. That handler performs the unchanged signed-cookie, state and provider validation. It uses the original registered redirect URI for token exchange. No tokens or credentials are put in a redirect URL.

Google's existing OAuth client has the new `/api/auth/oauth/google/callback` URL registered in addition to the previous callback. Existing store tokens and account records are unchanged. A new hostname requires signing in once; browser storage and host-only session cookies do not transfer from the old hostname. The public marketing host and its SEO canonical URLs are unchanged.


## Mobile chart views

At widths of 760px and below, forecast charts show the operating series as a single-line trend with labeled first/last-week values. Native expandable controls reveal weekly values/ranges and the full model chart. Full plots scroll within their own region, at readable scale, rather than expanding the page. Uncertainty and monthly demand use compact labeled summaries. Desktop plots and all underlying data/actions remain available. Model comparisons and SKU risk breakdowns start collapsed on phones and open on desktop; changing the viewport updates their default state. Inventory data tables become labeled product rows on phones, while analytics heatmaps show week labels and numeric values without hover.
