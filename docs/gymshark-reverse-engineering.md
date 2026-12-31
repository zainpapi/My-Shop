# Gymshark.com — Reverse-Engineering Audit

**Prepared for:** the ZFOR YOU build (Zain FOR YOU, Shopify Dawn 16.2.0)  
**Audit date:** 2026-12-29  
**Subject:** live public `https://www.gymshark.com/` (US/global storefront, English)  
**Purpose:** structural and visual reference only. Do **not** copy Gymshark logos, photography, copy, fonts or other brand assets into ZFOR YOU. Every rule below is described so an original store can reproduce the *system* (grid, rhythm, tokens, interaction patterns) with its own brand.

---

## 1. Executive summary

Gymshark is a **Next.js (Pages Router) storefront composed from Contentful page-builder modules, rendered over Shopify commerce data**. Pages are assembled from a small set of reusable modules (stage, product carousel, editorial carousel with tabs, image-text block, SEO block, rich-text), all sharing one design system ("FDS" tokens) and one component library.

The key things that make the site look and feel the way it does:

1. **62.5% root font size** with a rem-based 8px-ish spacing scale, so most component measurements are written in `rem` (1.4rem = 14px, 7.6rem = 76px, 62.5rem = 625px, etc.).
2. **A two-font editorial/performance pairing:** a heavy condensed display face for headings (uppercase, tight 0.9 line-height) and a clean sans for body/UI. Heading hierarchy is shallow and dramatic; body copy is small and restrained.
3. **A strict black/white/grey base** (`#ffffff`, `#f4f5f6`, `#dee0e3`, `#0d1012`, with `#dc0428` sale red and `#004eba` accent blue used sparingly).
4. **Editorial cards at 4:5**, product media at 4:5, and banner media at wide cinematic ratios (8:3 default, 4:3 for the two-up sale banners).
5. **Horizontal snap carousels** for products and editorial cards on desktop (4 cards per view for editorial, 5 for products), with a **2-column grid fallback** on mobile for editorial sections.
6. **Restrained, short motion:** 0.15–0.4s UI transitions; a signature 0.8s hero text rise (`cubic-bezier(.4,0,0,1)`); 0.2s image hover zoom (1.02); underline-sweep buttons; slide-in drawers/modals; a 25s linear marquee; an image-text block that rises 21rem into place over 1s.
7. **A transparent-to-solid editorial header** on hero pages, with a full-width mega menu built from 30rem nested panels, and a dark inverse footer.
8. **A long, module-driven home page** (11 modules) followed by dense PLP/PDP templates with faceted filters, a sticky 50vw gallery, size/colour selectors, reviews, recommendations and Get The Look.

Two real 404s exist in Gymshark's own XML sitemap (see §11). All 330 unique links embedded in the sampled home, collection, product and cart pages returned HTTP 200. "Zero 404s" must therefore be enforced in the ZFOR YOU build itself (route map + redirect map + automated link gate), not assumed from Gymshark.

---

## 2. Scope, method and evidence limits

### What was analysed

- Live rendered HTML of the homepage, a collection/PLP, a PDP, cart, search, shop-women, shop-men, accessories, blog index, one blog article, About, the Leggings Guide, one policy page and the 404 page.
- The Next.js `__NEXT_DATA__` payload of the homepage (Contentful module tree).
- Three live CSS bundles (main 837 KB, secondary 46 KB, small 2 KB) to extract tokens, grid rules, component rules, keyframes and breakpoints.
- XML sitemaps: `sitemap_pages_1.xml` (120 entries, 118 unique), `sitemap_collections_1.xml` (1,031), `sitemap_blog.xml` (426).
- An automated HTTP link-health pass over 1,340 unique same-site URLs.

### What was not verified

- **No visual review/screenshots or browser-computed geometry.** Live browser automation was unavailable in this environment, so all measurements come from source CSS/HTML/JSON. Responsive behaviour is derived from CSS media queries, not from rendered screenshots.
- **800 deep collection URLs** from the collections sitemap were blocked mid-run by the site's AWS WAF "Human Verification" challenge (HTTP 202, ~2 KB body), not by 404s. Three of them were rechecked slowly with browser headers and all returned 200; the rest remain unverified individually.
- **Blog sitemap URLs** were not bulk-checked (to avoid more WAF blocking); the blog index and one article were fetched successfully.
- **Account pages** (`/account`, `/account/login`, `/account/register`) redirect to `uk.gymshark.com/pages/account-error` in automated requests because the auth endpoint was rate-limited. Logged-in views, wishlist and checkout were not inspected.
- Some page-specific CSS (e.g. blog-article image grid rules) lives in route chunks that were not downloaded; those items are marked as partially extracted.
- Gymshark's live site changes frequently (merchandising, legal pages and collection sitemap entries change daily). Treat this as a point-in-time audit.

---

## 3. Platform and rendering architecture

| Layer | Observation |
|---|---|
| Frontend | Next.js (Pages Router, `__NEXT_DATA__` present), React, CSS Modules with hashed class suffixes (e.g. `header_header__KA3hF`). |
| Content | Contentful page model. Home `pageBody` is an array of typed modules: `stage`, `webProductBlockCarousel`, `webYourEditBlock`, `contentBlockCarousel`, `banner`, `webKeepShoppingFor`, `webSeoBlock`, `webImagetextBlock`, rich-text/content modules. |
| Commerce | Shopify product data and checkout (product cards carry Shopify product/variant IDs; Storefront-style data; shop pages are powered by Shopify). |
| Media | Contentful assets (`images.ctfassets.net`) proxied through Next.js Image optimisation (`/_next/image?url=…&w=…&q=75`) with responsive `srcSet` and `sizes`. Product media comes from Shopify/Gymshark CDN. |
| Page types | Configurable CMS pages (home, shop landings, landing/campaign pages, guides, About, policies), Shopify-backed templates (collection, product, search, cart), blog index/article, standalone 404. |
| Delivery | Server-rendered HTML with hydrated interactions (header menus, carousels, drawers, filters, product gallery, reviews). |
| Analytics/3P | Separate hosts for support (`support.gymshark.com`), tracking and careers; account auth is delegated to Shopify customer accounts. |
| Animation | Pure CSS keyframes/transitions plus JS-driven carousel/snap scrolling. No animation library observed in the markup. |

**Design system naming:** all tokens are prefixed `--fds-*` (colour, type, spacing, radii, overlays) with a small set of older `--color-*` / `--rounded-corners-*` aliases. Class names follow `component_element__hash` and modifiers `component_element--modifier__hash`.

---

## 4. URL architecture, sitemap and page inventory

### Main URL patterns

| Pattern | Template |
|---|---|
| `/` | Home (CMS modules) |
| `/pages/shop-women`, `/pages/shop-men` | Gender landing pages (CMS modules) |
| `/collections/{handle}`, `/collections/{handle}/womens`, `/collections/{handle}/mens` | Collection/PLP |
| `/products/{handle}`, `/products/{handle}?…` | Product detail |
| `/search?q=…` | Search results (PLP-like) |
| `/cart` | Cart |
| `/blog`, `/blog/category/{handle}` | Blog index / category |
| `/blog/article/{slug}` | Blog article |
| `/pages/{slug}` | Generic CMS/landing/legal page |
| `/pages/stores`, `/pages/stores/{store}` | Store locator / store detail |
| `/account`, `/account/login`, `/account/register`, `/wishlist` | Account / auth / wishlist |
| `support.gymshark.com/…` | Help centre (external host) |
| Any unmatched path | 404 page (returns HTTP 404) |

The **pages sitemap** (118 unique URLs) is a good census of what "all pages" means:

- Home and entry pages: `/`, `/pages/home`, `/pages/1`, `/pages/2` (test/legacy paths), `/pages/shop-women`, `/pages/shop-men`.
- Gender/funnel pages: `/pages/new-users`, `/pages/new-users/women`, `/pages/new-users/men`, `/pages/welcome-back/women`, `/pages/welcome-back/men`.
- Guides/hubs: `/pages/leggings-guide`, `/pages/fabric-guide`, `/pages/sports-bras`, `/pages/mens-shorts-guide`, `/pages/running-hub`, `/pages/we-do-gym`, `/pages/gymshark-66`, `/pages/gymshark-app`, `/pages/gymshark-training-app`, `/pages/loyalty`.
- Campaign/collab/event pages (many one-off landing pages): `black-friday`, `gifting`, `vital`, `power`, `onyx`, `relay`, `vengeance`, `soft-sense`, `everyday-seamless`, `modest-wear`, `bratz`, `cbum`, `sam-sulek-collab`, `megan-thee-stallion`, `francis-ngannou`, `whitney`, `libby`, `leana-deeb`, `analis`, `subject-6`, `lift-seamless`, `lift-miami-as-seen-on`, `lift-london-as-seen-on`, `events/lift-nyc-as-seen-on`, etc.
- Stores/events: `/pages/stores`, `/pages/stores/{store}`, `bond-street-store`, `nyc-pop-up`, etc.
- Company/CSR: `/pages/about-us`, `/pages/careers`, `/pages/sustainability`, `/pages/gymshark-factory-list`, `/pages/modern-slavery`, `/pages/pay-gap-reports`, `/pages/commitment-to-accessibility`, `/pages/group-tax-strategy`, `/pages/submit-a-fake`.
- Legal/policies: `/pages/privacy-notice`, `/pages/cookie-policy`, `/pages/terms-of-use`, `/pages/terms-and-conditions`, `california-privacy-notice`, `rest-of-the-world-privacy-notice`, `job-applicant-privacy-notice`, `cctv-and-access-control-privacy-notice`, `customer-app-marketing-promotions-events-and-social-media-privacy-notice`, `retail-wifi-terms-and-conditions`, `reviews-policy`, `customer-ratings-reviews-questions-answers-terms-of-use`, `gymshark-66-terms-and-conditions*`, `loyalty-*terms*`, promo terms pages.
- Promo/discount pages: `studentbeans`, `emergency-service-and-nhs-discount`, `bundles`, `share-your-style`, `worn-by-you`, `form`, `coming-soon`, `smartzer-test`, `updated-preferences`, `account-error`.
- Editorial/social: `as-seen-on-social`, `we-do-gym`, `studio-girl`, `pink-trend`.

Collections sitemap (1,031) mixes global handles and gendered sub-handles (`/collections/bottoms`, `/collections/bottoms/womens`, `/collections/bottoms/mens`), plus product-type, activity, colour, campaign and outlet/sale collections. Collection-card links in merchandising also carry `?banner_id=…` tracking parameters (do not create separate pages for those).

**Implication for ZFOR YOU:** campaign/promo pages are numerous and disposable on Gymshark; ZFOR YOU needs a stable, smaller set of route types with a redirect policy for retired campaign URLs.

---

## 5. Global shell

### 5.1 Announcement / USP strip

- A slim, full-width announcement bar sits above (or grouped with) the header; rotating USP messages use the `header_fadeInFadeOut` keyframes (0% opacity 0 → 20–80% opacity 1 → 99% opacity 0).
- Measured heights: `--usp-revolving-height: 4.8rem` (48px); grouped USP `--usp-grouped-height: 5.8rem`.
- The header wrapper `.header_wrapper-container` is `position: sticky; top: 0; z-index: 201; transition: top .3s ease-in-out, transform .3s ease-in-out`.
- On scroll, the wrapper offsets upward by the USP height (`top: calc(-1 * var(--usp-revolving-height))`), collapsing the strip so the header remains visible.
- Page anchor scrolling uses `html { scroll-padding-top: 8.5rem }` (85px) mobile and `13.7rem` (137px) at ≥1024px, so anchored sections are not hidden behind the header + USP.

### 5.2 Header

| Property | Mobile | Desktop (≥1024px) |
|---|---|---|
| Header bar | `.header_header` height **7.6rem (76px)**, padding 1.6rem, relative flex, background `#fff` | same height, padding 0, flex column |
| Inner wrapper | flex row, right aligned | **grid `1fr max-content 1fr`**, height 7.6rem, horizontal padding 4rem |
| Logo | `.logo_logo` 10rem × 1.8rem, centred absolute (right 2.2rem, top 1.1rem) | static, order centre, 10rem × 1.8rem, cursor pointer |
| Nav | Full-screen off-canvas panel: fixed, `left: -100%`, width 100%, height 100vh, white, z-index 3; opens to `left: 0` | Static row (`navigation_desktop--nav-items`), `display: flex`, height 100%, margin-left -1.6rem |
| Action icons | 4.4rem × 4.4rem hit areas, icons 1.9rem (account/wishlist 2.4rem) | same, search moves into desktop layout |
| Search | Icon-only button at <1440px | Full search trigger at ≥1440px; icon-only below |
| Wishlist | Hidden in header on mobile (`display: none`) | Visible in action bar |

**Transparent editorial header** (used on home, Women, Men):

- `headerStyle: "Editorial - Dark"` on the home page, `Editorial - Light` variants also exist.
- Transparent wrapper over hero: header background transparent; text, icons and SVGs forced white; logo `filter: brightness(0) invert(1)` (Light style: forced black text/icons, no filter).
- On hover (≥1024px, hover-capable) or when the menu opens: background switches to `#fff` (or inverse while menu-open) and text/icons switch to black; logo filter removed.
- Gradient option: `background: linear-gradient(180deg, rgba(0,0,0,.15) 30%, rgba(0,0,0,0))`.
- Page content gets a transparent-header container class so the hero sits under the header.

**Desktop nav item**: horizontal list, `padding: 1.5rem 0; margin: 0 1.6rem`, body font, capitalised label; 2px underline grows from `scaleX(0)` to `scaleX(1)` over `.25s ease-out` on hover/active.

### 5.3 Mega menu

- Full-width panel below the header, height `calc(100vh - 7.6rem)`.
- Backdrop: `rgba(0,0,0,.3)` with `backdrop-filter: blur(1.6rem)` (menu-item backdrop) or `blur(10px)` (global `--glass-backdrop-filter-10` on menu backdrop), fixed below the header.
- **Tier-1 panel** `.menu-item_tier1-panel`: flex column, `flex: 0 0 30rem`, height `calc(100vh - 7.6rem)`, white background, 1px `#dee0e3` top/right border.
- **Lists / sublists**: width 30rem, full height, padding 2.4rem (with deeper left inset for tier-1 lists), white, relative; sublists are absolutely positioned to the right (`right: -.1rem; top: -.1rem; transform: translateX(100%)`) and shown on focus/hover, `overflow-y: auto; padding-bottom: 15.2rem; z-index: 102`.
- **Featured tiles** in the flyout: width 26.8rem desktop, media aspect **3:2**, copy overlaid white with uppercase title, tag pill top-left (NEW/popular variants), circular CTA button 2rem–4rem at bottom-right.
- Featured-tile text is white over the image; copy width `calc(100% - 4rem)` desktop.
- Homepage header contains **172 anchors** in total, including nested nav/flyout links; top-level labels observed: **Women, Men, Accessories, Explore**.
- Nav taxonomy on desktop is tiered: column headings (e.g. Trending, Lifting, Loungewear, Leggings) each open a sublist of links; a final featured-tile column promotes campaigns/collections.

**Mobile menu**: full-screen white panel sliding in from the left; category tabs and nested accordion lists; header actions remain (search, account, bag). Body scroll is locked while open (standard drawer behaviour).

### 5.4 Search, account, wishlist, bag

- Search opens a search layer/overlay and routes to `/search?q=…`; the search results template mirrors PLP (filters, sort, grid, pagination).
- Account links to `/account`; wishlist to `/wishlist`; bag to `/cart` and mini-cart drawer.
- All are exposed as 4.4rem tap targets with text labels visually hidden or abbreviated.

### 5.5 Footer

- **Inverse dark footer**: background `#0d1012` (`--fds-color-surface-inverse`), white text.
- **51 anchors** on the home footer.
- **Columns** (desktop): Help, My Account, Pages/Company, and a Featured column ("more about gymshark") with 3 featured link blocks (blog, student offer, email sign-up).
- **Grid areas** (desktop): `navigation featured / payment social / copyright legal`; tablet: 2 columns; mobile: stacked accordions.
- Measured footer layout:
  - `.navigation_container`: grid-area `navigation`, desktop flex row, gap 2.5rem, padding 0 3rem 6.4rem; ≥1200px gap 3.5rem with 6.4rem left/bottom padding; each column max-width 15rem / min-width 7.5rem.
  - Column labels: body emphasis (700), capitalised, hidden below 1024px; links use body-base, muted grey, colour transition 125ms ease.
  - Below 1024px each column becomes a native `<details>` accordion (`navigation_accordion`), summary rotates its chevron 90° when open, and the link list is hidden until open.
  - Social row: grid-area `social-channels`, right aligned desktop, icon sizes 2.4rem mobile / 2.8rem desktop, gap .8rem, bottom padding 3rem.
  - Payment methods row: 8 payment icons.
  - Bottom bar `.footer_footer`: flex row, space-between, centered, height 7.05rem mobile / 9.6rem desktop, padding 2.4rem 1.6rem (4rem horizontal ≥768, desktop 4rem 6.4rem), background inverse.
  - Legal links: Terms & Conditions, Terms of Use, Privacy Notice, Cookie Policy, Modern Slavery.
  - Region selector (20 storefronts, e.g. US, UK, Europe, Australia/NZ, Canada, Gulf states, Nordics, etc.), language selector (English, Español), copyright line and tagline.
- Footer headline copy/labels must be replaced with ZFOR YOU equivalents (e.g. "Help", "About ZFOR YOU", "Journal", etc.).

---

## 6. Design system

### 6.1 Colour tokens

| Token | Value | Use |
|---|---|---|
| `--fds-color-surface-default` | `#ffffff` | Page and card surface |
| `--fds-color-surface-subtle` | `#f4f5f6` | Alternate section surface, input backgrounds |
| `--fds-color-surface-subdued` | `#dee0e3` | Image placeholder backgrounds, skeletons |
| `--fds-color-surface-inverse` | `#0d1012` | Footer, inverse buttons, header while menu open |
| `--fds-color-surface-accent` | `#004eba` | Accent surfaces/links |
| `--fds-color-surface-always-black` / `always-white` | `#0d1012` / `#ffffff` | Fixed surfaces |
| `--fds-color-border-default` | `#dee0e3` | Dividers, inputs, menu borders |
| `--fds-color-border-strong` | `#0d1012` | Active/selected borders, focus emphasis |
| `--fds-color-text-default` | `black` in root, `#0d1012` in components | Primary text; design value `#0d1012` |
| `--fds-color-text-muted` | `#767a7f` | Secondary text, body copy on rich text, meta |
| `--fds-color-text-disabled` | `#bec2c6` | Disabled text |
| `--fds-color-text-inverse` | `#ffffff` | Text on dark surfaces |
| `--fds-color-text-sale` | `#dc0428` | Sale prices, sale emphasis (also feedback-error) |
| `--fds-color-text-link` | `#0d1012` | Underlined text links |
| `--fds-color-text-accent` | `#004eba` | Accent links/states |
| `--fds-color-icon-default` | `#fff` (context-dependent) | Icons inherit text colour in header |
| `--fds-color-icon-sale` | `#dc0428` | Sale icons |
| `--fds-color-icon-disabled` | `#bec2c6` | Disabled icons |
| `--fds-color-feedback-positive` | `#009966` | Success/positive |
| `--fds-color-feedback-warning` | `#f5a70a` | Low-stock/warning |
| `--fds-color-feedback-error` | `#dc0428` | Errors |
| `--fds-color-overlay-on-light15` | `rgba(13,16,18,0.15)` | Scrim/controls over media |
| `--fds-color-overlay-on-light70` | `rgba(13,16,18,0.7)` | Strong scrim |
| `--fds-color-overlay-on-dark` | `rgba(255,255,255,0.15)` | Controls on dark media |
| Default focus | 1px accent outline | Buttons/links (`:focus-visible`) |
| Disabled button | `#6d6d6d` | Disabled state |

Optional brand palettes (red, ocean, green, yellow) exist in the legacy particle tokens for campaign theming; product/UX surfaces stay neutral. Stage sections can flip local text themes via `data-text-theme="dark|light"` / `stage-block_stage--text-light` (text and icon tokens overridden locally over hero media).

Glass/overlay tokens: `--glass-backdrop-filter-10: blur(10px)`, `-40: blur(40px)`, `-50: blur(50px)`, `--glass-dark-background-color: rgba(0,0,0,.8)`, `--glass-light-background-color: rgba(255,255,255,.5)`, `--glass-lightest-background-color: rgba(255,255,255,.3)`, `--glass-medium-background-color: rgba(255,255,255,.75)`.

### 6.2 Typography

Root: `html, body { font-size: 62.5% }` (1rem = 10px), `body { font: var(--fds-type-body-base) }`, smooth scrolling, `overscroll-behavior-y: none`.

| Token | Definition | Role |
|---|---|---|
| `--fds-type-display-fluid` | `800 clamp(3.2rem, 2.64rem + 1.5vw, 4rem)/0.9 "Plaak Gymshark"` | Hero/display headings (32–40px) |
| `--fds-type-display-max` / `min` | `800 4rem/0.9` / `800 3.2rem/0.9` | Static display sizes |
| `--fds-type-title-fluid` | `800 clamp(2.4rem, 2.12rem + .75vw, 3.2rem)/0.9 "Plaak Gymshark"` | Section titles (24–32px) |
| `--fds-type-title-max` / `min` | `800 3.2rem/0.9` / `800 2.4rem/0.9` | Static titles |
| `--fds-type-heading-fluid` | `500 clamp(1.8rem, 1.73rem + .19vw, 2rem)/0.94 "Plaak Gymshark"` | Card/component headings (18–20px) |
| `--fds-type-heading-max` / `min` | `500 2rem/0.94` / `500 1.8rem/0.94` | Static headings |
| `--fds-type-impact-fluid` | `400 clamp(2.4rem, 2.12rem + .75vw, 3.2rem)/1.15 "SN Skandia"` | Large sans statement text |
| `--fds-type-callout-base` | `400 1.8rem/1.4 "SN Skandia"` | Callouts |
| `--fds-type-body-base` | `400 1.4rem/1.4 "SN Skandia"` | Default body/UI text (14px) |
| `--fds-type-body-emphasis` | `700 1.4rem/1.4 "SN Skandia"` | Bold body/labels |
| `--fds-type-body-link` | `400 1.4rem/1.4 "SN Skandia"` | Links |
| `--fds-type-meta-base` | `400 1.2rem/1.3 "SN Skandia"` | Meta/labels (12px) |
| `--fds-type-meta-emphasis` | `700 1.2rem/1.3 "SN Skandia"` | Tag/badge text |
| `--fds-type-meta-link` | `400 1.2rem/1.3 "SN Skandia"` | Meta links |

- Display/title/heading headings are uppercase in banners, sections and nav; card titles in product cards are capitalised (not forced uppercase).
- Letter-spacing tokens are tiny relative rem values (`-0.001rem` to `-0.002rem`, positive up to `0.00265rem`) for fine adjustment; display headings also use `letter-spacing: var(--global-type-letterspacing-1neg-pc)`.
- Additional loaded families (campaign/legacy): **Anton** (`Anton, Montserrat, Helvetica, Arial, sans-serif`), **Bebas Neue**, **Druk Condensed Super** (with Helvetica/Arial fallbacks). Montserrat, Roboto and IvyPresto Display also appear in the font stack for specific campaign/editorial roles.
- Font licensing: Plaak Gymshark and SN Skandia are proprietary brand fonts. ZFOR YOU must use open/owned equivalents (see §12.2).

### 6.3 Spacing, radii and layout widths

**Spacing tokens** (`--fds-spacing-*`):

| Token | Value |
|---|---|
| `detail-fine` | 0.2rem (2px) |
| `detail-tight` | 0.4rem (4px) |
| `detail-next` | 0.8rem (8px) |
| `detaul-snug` (source typo) | 1.2rem (12px) |
| `detail-close` | 1.6rem (16px) |
| `detail-near` | 2.4rem (24px) |
| `separator-related` | 4rem (40px) |
| `separator-distant` | 6.4rem (64px) |
| `feature-relaxed` | 8rem (80px) |
| `feature-removed` | 12rem (120px) |

**Radii:** small 2px, standard 4px, large 8px, button pill 5rem (50px). Most images and cards are square-cornered (0 radius); tags use 4px; buttons are fully rounded pills.

**Layout widths / margins:**

- `--content-max-width: 3000px` (very wide screens); `--base-page-margin` = 1.6rem (16px) below 1024px, 4rem (40px) at ≥1024px.
- `--fds-spacing-utility-layout-margin-min: 1.6rem`, `max: 4rem`.
- Editorial/image-text containers: max-width 130rem (1300px), rising to 140rem at ≥1920px; about/image-text desktop padding 12rem 5.6rem.
- General content/copy measure around 90rem (900px).
- Common vertical rhythm: modules use 1.6rem / 4rem / 6.4rem / 8rem / 12rem paddings; section headings sit above carousels with 1.6–2.4rem gaps.
- Header heights/offsets: header 7.6rem; USP 4.8rem; footer bottom bar 7.05rem mobile / 9.6rem desktop.
- Layout vars observed: `--usp-grouped-height: 5.8rem`, `--nav-height: 3.5rem`, `--menu-height: 7rem`, `--nav-and-menu-height-desktop: 10.5rem`.

### 6.4 Breakpoints

Mobile-first CSS with min-width queries. Most-used breakpoints by rule count in the main bundle:

1. **1024px** (710 rules) — desktop navigation, page margin 4rem, desktop filter sidebar, desktop footer columns, 4-column product grid, PDP info width 41rem.
2. **768px** (304) — tablet: 3-column product grid, editorial carousels replace mobile grids, PDP becomes a 2-column flex layout with 32.5rem info column, footer two-column, image-text block becomes side-by-side.
3. **1440px** (43) — 5-column product grid, desktop search trigger, larger card detail padding.
4. **1223px** (35) — jumbo marquee scale-up, certain grid overlays.
5. **1200px** (22) — wider footer gaps/padding.
6. **1920px** (18) — wider containers and type/grid tweaks.
7. Smaller/one-off: 500px, 2560px, max-width 767px, max-width 1023px, 1024–1439px, 1024–1199px, 1421px; hover-capable and `prefers-reduced-motion` queries.

ZFOR YOU can implement the primary five (480 optional, 768, 1024, 1280/1440, 1920) and keep 1223/1200 as optional fine-tuning.

### 6.5 Grid primitives

**Generic CSS grid utility** (`grid_grid`):

```css
display: grid;
grid-template-columns: var(--column-template, repeat(var(--columns, 1), 1fr));
column-gap: var(--column-gap);
row-gap: var(--row-gap);
```

Used with inline custom properties, e.g. mobile content grid: `--columns: 2; --column-gap: 4px; --row-gap: 16px; --column-template: repeat(2, 1fr)`.

**Editorial/card grid (`card-grid` pattern on landing pages):**

- Grid gap 0.8rem, page padding 1.6rem.
- Amount 1 → 16:9 desktop; amount 2 → 1:1; amounts 3/6 → 3 columns; amounts 4/7 → 4 columns (first 3 of 7 span double width on desktop); mobile falls back to horizontal scroll of 80vw cards.
- Home editorial sections use the `.content-carousel_grid` wrapper padded by `--base-page-margin`.

**Home content-carousel pattern:**

- Mobile: 2-column grid of 4:5 editorial cards, 4px column gap, 16px row gap (`mobile-grid_mobile-grid`).
- ≥768px: desktop carousel (`content-carousel_hidden-on-mobile` becomes block; mobile grid hidden). Horizontal `<ul>` flex list, slide gap 4px, 4 cards visible for editorial (`data-children-to-show="4"`), 5 visible for product carousels (`data-children-to-show="5"`); padding-left removed at ≥1024px. Card widths are set with `flex-basis: calc((100% / 4) - .3rem)` for editorial rows.
- Header row: title left, "view all" underline link, circular prev/next buttons right (`carousel_header`, `carousel_buttons` with dark/light variants); arrow buttons are disabled at scroll ends.
- Scrollbars hidden by default; scrollers use `scroll-snap-type: x mandatory`.

**Product grid (`product-grid_grid`):**

| Viewport | Columns | Gap |
|---|---|---|
| <768px | 2 (`repeat(2, calc(50% - 2px))`) | row 2.4rem (24px), column 0.4rem (4px) |
| ≥768px | 3 equal | 1.6rem / 0.4rem? (grid-gap inherits: row 2.4rem, column .4rem from base; cards line up with 4px gutters) |
| ≥1024px | 4 equal | same |
| ≥1440px | 5 equal | same |

Modifiers exist for single-view (1 column), list-view (mobile 1 column; image + info side-by-side), embedded banners spanning all columns, row-2/3 banner ordering and slim banners. Current collection grids use the standard multi-column grid.

**PLP layout**: intro/header section (title, product count, link-card carousel, gender quick filters), then desktop two-column layout with a filter sidebar and a product-column grid; mobile shows sticky filter/sort triggers and opens filters in a sheet. Sort, pagination and active-filter chips sit with the grid.

**PDP layout (`pdp_main`):**

- Mobile: stacked; horizontal snap gallery then information column.
- ≥768px: flex row; information column fixed `32.5rem`; ≥1024px information column `41rem`; gallery takes the remaining width.
- Gallery (`.image-gallery_gallery`): 4:5 media, mobile horizontal snap (`100vw` slides); at ≥768px `width: 50vw`, `height: calc(100vh - 10.4rem)` and the gallery wrapper is `position: sticky; top: 10rem`; at ≥1024px it scrolls vertically with a dynamic two-image row layout (`grid`-like flex basis `calc(50% - .8rem)` for paired items; some items full width). With 6 images the layout alternates paired/full-width.
- Gallery rows/controls: vertical image-index bullets at left on desktop, bottom center on mobile; zoom cursor and zoom modal; video slides supported.

**Footer grid**: areas `navigation featured / payment social / copyright legal` desktop; two columns tablet; stacked accordions mobile.

---

## 7. Component catalogue

### 7.1 Product card

Files/classes: `product-card_*`, `product-price_*`, `colour-swatches_*`, `quick-add_*`, `wishlist-button_*`, `animated-heart_*`, `tags_tags`, `tag_tag`.

- Structure: `<article role="listitem" aria-label="product">` → card wrapper → image container (`.product-card_image-wrap-container`) → scrollable image strip → tag container → wishlist button → quick-add (mobile overlay) → details wrap → title link → meta (colour/fit) → price container.
- **Image slot:** 4:5 (`padding-top: calc(5 / 4 * 100%)`), `object-fit: cover`, background `surface-subdued` while loading. Cards typically hold **2 images** in a horizontal scroll-snap strip (`overflow-x: scroll`, `scroll-snap-type: x mandatory`, each image `min-width: 100%`, `scroll-snap-align: start`, scrollbar hidden) so customers swipe/scroll on the card to see the second view. PLP cards may include a colour-swatch count; sampled PLP: 60 product cards / 120 card images.
- **Hover behaviour (pointer devices):** image strip can be scrolled or auto-advanced; quick-add button appears; wishlist heart sits top-right and animates (`animated-heart_pulse`, `wishlist-button_rotate`).
- **Wishlist button:** 3.2rem circular/pill hit area, heart icon, toggles filled/empty with pulse/rotate keyframes; `wishlist-button--collection`, `--pdp`, and small variants.
- **Tags/badges:** top-left stack, meta-emphasis uppercase, height ~1.9rem, radius 4px, 4px inset; e.g. sale/outlet/new; rotating multi-tag animation (`tags_tag-one` 3.1rem step up, `tags_tag-two` cycling) when a product has two promo tags.
- **Quick add:** mobile circular/rounded add button overlay on the first image (padding .6rem 1rem 1rem .6rem, 3.2rem circle icon); tapping it opens the bottom-sheet quick-add (`quick-add_slide-in` from `translateY(100%)`, backdrop fade to `rgba(0,0,0,.8)`), with size selection/add-to-bag. On desktop the quick-add button is a full-width pill inside card details: min-height 5.1rem, padding 1.6rem 2.4rem, border-radius 5rem, inverse surface (black) with white text, hover state animation.
- **Details:** padding-top 1.6rem (2.4rem at ≥1440px); title `.product-card_product-title` uses body-base, 2-line clamp, capitalised; fit/colour meta in muted text; price in body-base, compare-at price in sale red with line-through; optional star rating; reviews count.
- **Semantics:** title link wraps the name; card is keyboard-focusable (focus ring via pseudo border); tags and wishlist are buttons; image strip is horizontally scrollable with touch.

### 7.2 Editorial / content card

Classes: `editorial-card_*`.

- Structure: `<a>` (clickable card) containing media (`.editorial-card--image` + aspect class), optional title-only mode, content (`.editorial-card--content`: flex column, align-items flex-start, gap .8rem, padding-top 1.6rem), title (body-base), optional body (rich text, body-base; links underlined) and CTA underline link.
- **Aspect classes (image slots):**
  - `--image-widescreen`: 16/9
  - `--image-landscape`: 5/4
  - `--image-square`: 1/1
  - `--image-medium`: 4/5 (used across the home editorial cards; source images 1080×1350)
  - `--image-portrait`: 9/16
- Media uses `object-fit: cover`, placeholder `surface-subdued`, `overflow: hidden`.
- **Hover (hover:hover + no reduced motion):** image scales to 1.02 with `transition: transform .2s ease-in-out`. No card lift or shadow.
- Variants: `--theme-dark` (black title/CTA, muted body, white card background) and `--theme-light` (inverse text on imagery), `--center` (centered content/title), `--inset-none`, `--title-only`, `--cta`.
- Editorial cards are used inside content carousels and `card-grid`s for category tiles, campaign tiles and "explore more" cards.

### 7.3 Stage / banner

Classes: `stage-block_*`, `banner_*`.

A **stage** is a full-width hero module (`section.stage-block`), optionally with:

- Announcement ticker (`stage-block_announcement` / `stage-block_stage-ticker`).
- Background media (`.stage-block_background`: absolute fill, z-index 0, pointer-events none; image/Next-Image fill `object-fit: cover`, `sizes="100vw"`).
- Rich content (`.stage-block_content`: relative, z-index 1, padding 0 1.6rem mobile / 0 4rem desktop).
- Inline banners grid (`.stage-block_banners`: CSS grid, single column mobile, gap 8px; `--inline` uses `repeat(var(--stage-banner-count, 1), 1fr)` at ≥768px).
- Text themes: `data-text-theme="dark|light"` / `--text-light` / `--text-dark` flip local text/icon/button tokens to keep contrast over media.
- Full-bleed variant (`stage-block_stage--full-bleed`): `height: calc(100dvh - var(--usp-revolving-height))`, banners/banner items 100% height, banner aspect variables set to `auto`.

**Banner hero** (`.banner_hero`):

- Default aspect: **2/3 mobile** (`--banner-aspect-ratio`), **8/3 desktop** (`--banner-desktop-aspect-ratio`) from ≥768px.
- Count-specific aspect overrides in a banners grid:

| Inline banner count | Mobile | Desktop (≥768px) |
|---|---|---|
| 1 | 3/4 | 8/3 |
| 2 | 1/1 | 4/3 |
| 3 | 1/1 | 4/5 |

- Display type: flex, align-items flex-end (bottom-aligned by default); central/center alignment variants exist.
- Overlay: `.banner_gradient` absolute bottom 70% height, `linear-gradient(0deg, rgba(0,0,0,1), rgba(0,0,0,0))`, opacity .3, pointer-events none; enabled by `showImageGradient`.
- Content: `.banner_content` z-index 1, full width, padding 12rem 1.6rem 1.6rem mobile; ≥1024px padding 12rem 4rem 4rem, max-width `calc(content-max-width + 12rem)`, centered; flex column gap 2.4rem. Inner text block max-width 40rem, gap 1.2rem.
- Headings: `display-fluid` / 4rem Plaak 800 with tight tracking; body: body-base; CTA container flex wrap, gap .8rem.
- Alignment data from Contentful: Bottom Left, Center, etc. The two home sale banners use `contentAlignment: "Bottom Left"`, `textColour: "Light"`, `useSaleTheming: false`.
- Media controls (video/carousel): 3.2rem buttons, bottom-right at 1.6rem inset, `overlay-on-light15` background, white icons.
- **Entrance animation:** content and CTA containers start hidden (`opacity: 0; visibility: hidden; translateY(12rem)`), then on `data-entrance="in"` play `banner_banner-enter` `.8s cubic-bezier(.4,0,0,1) both`; CTA container has `animation-delay: 50ms`. A `banner_banner-failsafe` runs after 4s at `.01s` to reveal content if JS/observer does not fire. Reduced-motion disables the animation and shows content immediately.
- Asset data measured on home stage: background 3840×1440 (8:3); desktop banners 4:3; mobile banners 1:1.

### 7.4 Carousel

Classes: `carousel_section`, `carousel_carousel`, `carousel_buffer`, `carousel_header`, `carousel_buttons`, `tabbed-carousel_*`, `content-carousel_*`.

- `section.carousel_section`: width 100%, flex wrap, space-between.
- Header: heading (H5/title style, uppercase), optional "view all" underline link, circular prev/next buttons. Buttons show chevrons, disabled state at ends; variants for dark/light backgrounds.
- Track: `ul.carousel_carousel` — flex, align-items flex-start, `overflow-x: auto`, `overflow-y: hidden`, `scroll-snap-type: x mandatory`, gap 0.4rem (detail-tight from tokens? CSS uses `gap: var(--fds-spacing-detail-tight)`, i.e. 4px); CSS vars `--mobile-padding: 16px; --tablet-padding: 32px; --slide-spacing-mobile: 4px; --slide-spacing-desktop: 4px`; padding-left is 16px on mobile, 0 at ≥1024px.
- Slide count: `data-children-to-show` / `--childrenToShow` (4 editorial, 5 product). `content-carousel_content__section--offset` forces `li` basis `calc((100% / 4) - .3rem)` on desktop. A `.carousel_buffer` spacer may be appended for end alignment. Scrollbars are hidden until hover (WebKit).
- Tabbed variants: pill/bordered tab buttons above the carousel (`padding: .8rem 1.6rem`, 1px default border, active strong border + dark text, transition .15s); tab panels are hidden/shown; tab labels in the home modules are listed in §8.1.
- Product carousels are wrapped in `.product-carousel-block_section` / `.product-carousel_product-wrapper`.
- Mobile behaviour: product carousels stay horizontal snap rows; editorial modules swap to a 2-column grid (see §6.5).

### 7.5 Buttons and links

- **Base button** (`button_button`): inline-flex, transparent, min-height 3.2rem, text button; 2px underline pseudo-element; loading/success overlays; disabled state `#6d6d6d`; focus-visible 1px accent outline.
- **Primary button** (`button_button--primary`): pill radius 5rem, min-height 5.1rem, padding 1.6rem 2.4rem, inverse surface (#0d1012) with white text on light banners; used for "Shop Women's", add-to-bag, quick-add; white/inverse variants on dark media.
- **Underline sweep** (`button_button-underline`): hover animation left-to-right 1.2s (`@keyframes button_button-underline`: 0% right 0/width 50% → 49% width 0 → 50% left 0 → 100% width 100%). Used for text links / "view all".
- **Text links** (`fds-type-body-link`, underline with offset; rich text underline; hover colour may shift from default to muted).
- **Circular icon buttons**: carousel arrows, close buttons, social links, filter clear; mostly 3.2–4.4rem.

### 7.6 Tabs and accordions

- **Tabs (pill style):** inline-flex row, labels body/meta emphasis, 1px `#dee0e3` border (border-radius 5rem in tabbed carousels), padding .8rem 1.6rem, active = 1px strong border + default text, inactive muted; transition .15s; tab panels hidden with `hidden` state and ARIA `role="tabpanel"`, `aria-labelledby`.
- **Accordions (PDP info, mobile footer, FAQ):** header row `accordion_info` (flex, space-between, padding 1.6rem 0, chevron 1.6rem), content `accordion_content` (body-base, muted text, links underlined, headings callout-base); `[open]`/expanded state rotates the chevron/plus-minus icon; used with native `<details>` in footer or JS-controlled panels in PDP.
- **PDP info tabs:** "Designed For / Description / Features / Size Guide" (tabbed container with accordions/sheets) plus FAQ accordion in reviews/help areas.

### 7.7 Forms and inputs

- Inputs: 1px default border, radius 4px, min-height 4.4–5.1rem, body text; placeholder muted; focus border strong/accent; full-width pill button often beneath.
- Newsletter/email sign-up forms (footer feature, blog): email field + submit button, reCAPTCHA/consent microcopy.
- Size/colour selectors: size buttons are rectangular/pill chips with border; out-of-stock/will-restock states (`size--out-of-stock`, `--will-restock`, `--stock-alert`); loading spinner keyframes; colour swatches are circular colour-fill buttons with active ring (PDP colour swatches + PLP filter swatches); "more swatches" button when >N colours.
- Selects: custom-styled dropdowns (`.dropdown_*`) for sort, size/region/language, review sort; option lists show check state; full-screen sheet on mobile for filter/sort.
- Validation/errors use feedback-error red; positive uses green; warning yellow.

### 7.8 Filter facets and sort (PLP/search)

Classes: `filtering-and-pagination_*`, `filter-groups_*`, `filter-item_*`, `quick-filter_*`, `quick-filter-groups_*`, `radio-filter_*`, `colour-filter-item_*`, `size-filter_*`, `standard-filter_*`, `mobile-sticky-banner_*`, `filter-trigger-new_*`.

- Desktop (≥1024px): left sidebar with collapsible filter groups (heading + clear-all; each group with count badges; content expansion). Groups include category, colour (swatch grids with labels/counts), size (grid four sizes), fit, etc.
- Mobile/tablet: sticky bottom/toolbar with "Filter" and "Sort" triggers; filter trigger shows a count badge; selection opens a full-screen or bottom sheet with apply/clear.
- Quick gender/category filters appear as horizontal chip/filter rows above the grid on gender/category PLP.
- Sort dropdown (e.g. Best Selling / Price / New); pagination includes numbered pages and next/prev links at the end of the product column.
- Active filters are removable chips or a clear-all link; URL query parameters encode facet selections.

### 7.9 Sheets, modals and drawers

- A shared modal pattern: backdrop fades `rgba(0,0,0,0)` → `rgba(0,0,0,.8)`; panel enters with `translateY(100%)` (bottom sheet/modal) or `translateX(±100%)` (drawers); closes with mirrored out keyframes. Variants cover: generic modal, mobile modal, quick-add, mini-cart, bag preview, quick-look, review modal (slide from left/right/bottom), zoom modal, get-the-look modal, shop-the-look, opt-in modal, remove-all, sign-in prompt, member ID, size guide, gallery zoom.
- Panels have header with title and close button (X), scrollable content, safe-area padding.
- Only one overlay is active at a time; body scroll is locked (typical implementation); ESC and backdrop click close.
- **Quick-add** opens from the bottom with a product summary, size picker and add-to-bag; **mini-cart/bag preview** slides in from the right (desktop) or up (mobile), shows line items, shipping message, totals/checkout CTA.

### 7.10 Reviews, ratings and social proof

- PDP includes star rating summary, review count, average ratings bars with labels, review cards (skeleton loading, shimmer), filters/sort for reviews, review modal for writing/reading, and an AI review summary line.
- Star icon set (`stars_star`), wishlist heart, low-stock pulse ring (`low-stock-alert_pulse-ring`), average-ratings bars, review skeleton cards.

### 7.11 Badges, tags and feedback

- Product tags as described; stage banners can include countdowns and promo tags; header USP strip rotates messages; `snackbox` toasts slide up from the bottom with in/out keyframes (duration ~.4s typical); skeleton loaders use `skeleton_shimmer` (45° swipe) and per-component shimmer keyframes.

### 7.12 Image/media component

Classes: `media_media`, `media_mobile`, `media_desktop`, `image_image-wrap`, `image_image-wrap-second`.

- Contentful media often provides separate mobile and desktop assets; the component renders one or the other based on a `data-desktop-breakpoint` attribute (observed `tablet`) and media queries.
- Images use Next `<Image>` with `fill`, `sizes="100vw"` or column-specific sizes, responsive `srcSet` (82w–3840w observed), `loading="lazy"` except likely LCP hero images, `decoding="async"`, `object-fit: cover`, `alt` (decorative images allow empty alt).
- Placeholder/loading colour is `surface-subdued`; broken-image fallback exists in PDP gallery (`no-image`, 44.8rem min-height mobile, 60rem ≥768, 100.63rem ≥1223).
- Videos in banner/gallery use `<video>` with a 4:5 aspect, overlay `rgba(255,255,255,.1)`, and custom controls.

---

## 8. Page templates A–Z

### 8.1 Home page — module stack

URL: `/` (also `/pages/home`). Header style: `Editorial - Dark` (transparent over hero). `pageStyle: Default`. Contentful `pageBody` has **11 modules** in this order:

| # | Module type | Label / title | Details |
|---|---|---|---|
| 0 | `stage` | sale launch hero (`variant: "sale-traffic-funnel"`) | Text theme dark; 3840×1440 background art; slim/rich announcement content; **2 inline banners** (Women/Men CTAs), desktop 4/3, mobile 1/1, 4:3 data override; gradient overlay; bottom-left content; primary CTA text "Shop Women's" / "Shop Men's" in the sampled payload. |
| 1 | `webProductBlockCarousel` | BEST OF SALE — Womens | `displayAs: carousel`, gender Womens, **10 products**, 5 visible per desktop view; product cards 4:5. |
| 2 | `webProductBlockCarousel` | BEST OF SALE — Mens | Same, **10 products**. Combined with #1: 20 product cards in home SSR. |
| 3 | `webYourEditBlock` | "Welcome to your edit" | Personalised/editorial block: title, copy, CTA text, background colour, image-overlay toggle, jumbo flag. |
| 4 | `contentBlockCarousel` | WOMEN'S SALE | 1 panel, 4 content cards (Content Card), image 1080×1350 (4:5), mobile 2-col grid / desktop 4-card carousel, "view all" link. Sample card titles include category price-promo labels. |
| 5 | `contentBlockCarousel` | MEN'S SALE | 1 panel, 4 content cards, same layout. |
| 6 | `contentBlockCarousel` | POPULAR RIGHT NOW | **2 panels (tabs): Women / Men**; 4 cards each; tabs switch carousel content. |
| 7 | `contentBlockCarousel` | How do you train? | **2 panels (tabs): Women / MEN**; 4 cards each; brand-awareness editorial cards about training categories. |
| 8 | `webKeepShoppingFor` | (personalisation) | Recommendation rail based on browsing; includes top/bottom spacing fields for mobile/desktop. |
| 9 | `contentBlockCarousel` | WAIT THERE'S MORE… | **4 panels (tabs): Guides (3 cards), Trending (5), Training (4), Apps (1)**; mixed card counts per tab; card grid/carousel handles fewer cards. |
| 10 | `webSeoBlock` | SEO category block | 4 categories (Women's Leggings, Women's Gymwear, Mens Gymwear, Accessories), each with title/display name, collections list, logged-in-only flag; rendered as SEO heading + link/collection blocks above footer. |

- `contentBlockCarousel` panels expose `label`, `title`, `contentType ("Content Card")` and `promotionMode ("None" for most; undefined for the Explore More panels)`.
- The home SSR contains **119 `<img>` elements** and **74 editorial-card instances** (mobile grid + desktop carousel duplicates per section) plus 20 product cards.
- Section order creates the visual rhythm: hero/funnel → two product carousels → brand/personal edit → category sale grids → tabbed trend rails → training tabs → personalised rail → explore-more tabs → SEO links. Module spacing is token-driven (roughly 4–8rem between modules, tighter within carousels).
- DOM sequence from top: transparent sticky header + USP strip → `<main id="MainContent" data-testid="home-page">` with `page_page-container--transparent-header` → stage → carousels → footer.

### 8.2 Shop landing pages (Women / Men)

URLs: `/pages/shop-women`, `/pages/shop-men` (top-nav "Women"/"Men" paths may route here or to collections). Same page-builder system as home:

- Header style `Editorial - Dark` (transparent over stage).
- Modules observed in the fetched pages/Next payloads: stage hero → Your Edit/personal edit → product carousel with quick categories → category content carousels → mid-page banner → bestsellers carousel → "How do you train?" tabbed carousel → keep-shopping-for rail → SEO block.
- Same product/editorial card components; shop pages also show ~20 product cards in SSR (matching two product carousels).
- Sub-links inside nav go to `/collections/{...}/womens` or `/mens`.

### 8.3 Collection / product listing page (PLP)

URLs: `/collections/{handle}`, `/collections/{handle}/womens`, `/collections/{handle}/mens`; also `/collections/{category}-filter/...` patterns redirect. Tested with `/collections/...` and `/accessories`.

Structure top-to-bottom:

1. **Collection header**: lowercase-plain or uppercase title, product count, optional link-card horizontal carousel (campaign links), quick gender/category filter row.
2. **Filter/sort toolbar**: desktop sidebar vs mobile sticky Filter/Sort buttons. Filter groups with counts, clear-all, radio and swatch options.
3. **Product grid**: `product-grid_grid` — 2 columns mobile, 3 at ≥768, 4 at ≥1024, 5 at ≥1440; gap row 2.4rem / column .4rem. Sampled collection page rendered **60 product cards** (each with 2 snap-scroll card images; 120 card images). Products show tags, wishlist, quick-add, swatches, title, fit/colour meta, price, compare-at price, rating.
4. **Pagination**: numbered pagination / prev-next beneath the product column (plus infinite/load-more patterns on some campaigns).
5. **Recommendations/SEO blocks** may follow (on some collections) and the shared footer.

Empty/no-results and error states exist inside `filtering-and-pagination_collection-page-container` (no-results message + clear filters). Product grid also supports single-view and list-view modes, embedded promo banners spanning grid columns, and "slim banner" insertions (a banner card inserted after N products).

### 8.4 Product detail page (PDP)

URL: `/products/{handle}`; sampled page is a product with 6 gallery images and a large recommendations set.

**Layout and module order:**

1. **Breadcrumb** (when present) / top spacer.
2. **Two-column main** (`pdp_main`, data-testid `pdp-page`):
   - **Left: image gallery** (`image-gallery_*`, `data-amount="6"`, `data-testid="pdp-mediaGallery-select"`): mobile horizontal snap carousel (100vw, 4:5 slides, image-index bullets bottom center); ≥768px a 50vw sticky gallery (`top: 10rem`) whose image stack scrolls vertically inside `calc(100vh - 10.4rem)`; at ≥1024px a dynamic two-column layout pairs most images (`calc(50% - .8rem)`) with some full-width images; cursor zoom-in overlay, zoom modal, video support; image index slider moves left (vertical) on desktop; image counter/slider; no-image fallback.
   - **Right: product information** (`product-information_information`): tags row; title; fit link/meta; price + compare-at (sale red, line-through); AI review summary; star rating + review count link; colour swatches (`pdp-colour-swatches_*`, circular swatches, active ring, more-swatches control); size selector (size chips with stock/restock states; size guide button opens size-guide sheet/modal; single-size shortcut); add-to-bag primary pill button (with loading/success overlays); wishlist button; payment provider icons/messages (Klarna, Afterpay, Sezzle, etc.); USP list (delivery/returns promises); estimated delivery/postcode check; "Get The Look" (3 product cards) / styling recommendations; back-in-stock email form for sold-out sizes; delivery & returns info sheet links; share button (tooltip on hover).
   - Sticky/mobile add-to-bag bar appears while scrolling (mobile sticky CTA) so the primary action stays available.
3. **Product tabs/accordions**: Designed For / Description / Features / Size Guide (tabbed/accordion content, rich text, lists; size guide opens modal or inline panel).
4. **Product recommendations**: "You might also like" / "Complete the look" product carousels; the sampled PDP SSR contained **53 product cards** in total across recommendation modules.
5. **Reviews block**: rating summary (average + distribution bars), review filters/sort, review cards (skeleton shimmer while loading), review modal, write-review flow, AI summary.
6. **SEO/footer**.

**Gallery specifics:** `.image-gallery_gallery` base is `overflow-x: scroll; width: 100vw; aspect-ratio: 4/5; position: relative; display: flex; scroll-snap-type: x mandatory;`; slides `.gallery--item` are `min-width: 100%; scroll-snap-align: start; aspect-ratio: 4/5; background: surface-subdued; overflow: hidden;`; images fade in `opacity .3s`; gallery controls are 3.2rem. Desktop gallery media height is viewport-constrained, unlike the 4:5 flow on mobile.

### 8.5 Search results

URL: `/search?q=…`. The fetched `/search` page uses the PLP shell (`filtering-and-pagination_collection-page-container`, filter groups, mobile filter trigger, product column, pagination) with a search header. SSR renders a grid of **product card skeletons first** (60 skeleton/card instances in the sample; 180 skeleton text placeholders) before hydrated results load; search results then behave like a product grid with filters/sort. A search-glow-up/suggested-terms modal exists (`search-glow-up-modal_*`, suggested-terms fade-in).

### 8.6 Cart

URL: `/cart`. Empty state (`empty-view_empty-view`): centered image (bag/empty icon), title, subtitle, CTA buttons "Shop Mens" / "Shop Womens" (primary pill buttons); `cart-page_progress-bar` with 5 steps at top (free-shipping/progress steps; current step highlighted). The filled cart uses line items, remove-all dialog, shipping message/progress, discount code, order summary and checkout CTA (inferred from `mini-cart_*`, `bag-preview_*`, `line-items_*`, `shipping-message_*`, `discount-code_*` keyframes and components; the fetched cart was empty). Mini-cart drawer opens from the header bag icon (slide-in right desktop / slide-up mobile; backdrop to rgba(0,0,0,.8)).

### 8.7 Blog

**Index `/blog`:**

- `home_layout` blog shell with top nav categories: Gymshark, Product & Style, Fitness, Health, plus Explore/Menu for mobile and a search trigger.
- Hero/Featured section with numbered editorial features (01–05) and category labels.
- "The latest" list: article cards with category tagline, title, date; "Load More" button; status line "Viewing 0 – 5 of 386 articles" (386 articles indexed at audit; blog sitemap has 426 URLs including categories).
- "Editors Picks" list (author/category metadata).
- SEO link directory of categories (Gymshark: Events, Campaigns, Partnerships, Loyalty Program, Product, Leggings Guide, Sports Bra Guide, Shorts Guide; Fitness: Bodybuilding, Arm Workouts, Leg Workouts, Hybrid Training, Running; Health: Nutrition, Recipes, Mindset & Wellbeing).
- Newsletter block: heading, email input, consent checkbox/microcopy, submit button.
- Article cards (`article-post-card_*`): image container, tagline/date, title, supporting text; responsive grid/list.

**Article `/blog/article/{slug}`** (sampled "How To Become A Gymshark Athlete"):

- Article shell: reading progress bar; category label, title, date/edited date, contributor/author link, hero media, share controls.
- **Two-column layout** (`right-column-article_layout`): left body column (rich text + image-grid modules + accordions + embeds + tables), right column: table of contents (`table-of-contents_*`), author bio, live chat, related links; on mobile the right column collapses below/into the flow.
- **Table of contents** with jump links (CONTENTS heading + nested list).
- **Image grid modules** (12 image wrappers, 6 captioned items in sample): single or multi-image rows, caption wrapper/caption text; rows adapt desktop/mobile (`image-grid_desktop-image-row`).
- **FAQ accordions** (6 accordion items in sample), author bio, "You might also like" related article cards, live-chat help entry.
- Body styling via `rich-text-copy`: headings margin-bottom 1.6rem; paragraphs body-base muted; bold body-emphasis; lists disc/decimal with 1.9rem left padding; links underlined default colour; centered variant available.

### 8.8 About / brand pages

URL: `/pages/about-us`. Authored as stacked `webImagetextBlock` modules (3 observed):

- `.image-text-block_container` max-width 130rem centered, desktop padding 12rem 5.6rem (overflowing to 140rem at ≥1920px).
- `.image-text-block_section`: mobile column; ≥1024px row with gap 6.4rem, content column 50%; `--reverse` alternates image/text side (`flex-direction: row-reverse`).
- Media asset and rich copy; optional social overlay centered on image.
- **Scroll-reveal motion:** `.image-text-block_asset` starts `opacity: 0; transform: translateY(21rem)` and transitions `all 1s cubic-bezier(.42,0,.28,1)`; `.image-text-block_animate` sets `opacity: 1; transform: translateY(0)`.
- Rich content includes headings, paragraphs, values grid, team list etc. A back-to-top button sits at the bottom (`page_back-to-top`).

### 8.9 Guide / editorial landing pages (e.g. Leggings Guide)

URL: `/pages/leggings-guide`. Content-heavy hybrid page built from the same module kit:

- Video/banner hero.
- Bestseller product cards.
- Top-10 ranked carousel with ranking badges (`top-10-product-carousel_card-wrapper`, `_badge`; 10 ranked cards).
- Shop-by-training / category editorial carousels.
- Promo banner.
- Feature cards / editorial content.
- Rich-text fit section.
- "Find your fit" card grid.
- "Find out more" guide cards.
- Final product carousel (70 product-card instances total, 40 editorial card instances, 10 top-10 badges in the sampled page).
- Uses the same 4:5 media, editorial cards, carousels and content-grid rules as home; header/footer are shared.

### 8.10 Generic CMS / policy pages

URLs: `/pages/privacy-notice`, `/pages/terms-of-use`, `/pages/cookie-policy`, `/pages/accessibility`, etc. Minimal, typographically restrained template:

- `.page_page-container` with a single centered content column (`text_text--center` on intro where configured), rich text via `.rich-text-copy` (headings, muted body, lists, links), optional tables of contents/jump links, back-to-top button.
- Policy pages can embed sub-policy sections and links; content width keeps readable measures (~90rem max); no cards/JS beyond accordions/back-to-top.
- Legal/policy content is Gymshark-specific and must be written originally for ZFOR YOU (or use appropriate counsel).

### 8.11 Account / auth / wishlist

- Routes `/account`, `/account/login`, `/account/register`, `/wishlist` are present in header/footer and return 200 at the routing level, but automated requests were redirected to `/pages/account-error` ("Unexpected Account Error" / auth rate limit at `/u/login`). Real-browser login/registration, account dashboard, orders, addresses and wishlist pages were **not inspected**.
- Structurally they live outside the CMS page builder (Shopify customer accounts) and use the shared header/footer shell. ZFOR YOU should either build its own complete account experience or omit account links until implemented — never leave a dead `/account` link.

### 8.12 404 page

- Unmatched URLs return **HTTP 404** with a compact standalone template (3.9 KB, minimal inline CSS, shared header/footer omitted in the error body).
- Content: large "404" numeral, headline, short supporting line, primary/text "Back to home" link; title "Gymshark".
- The 404 page is not a redirect; status is 404 and the design is intentionally sparse.

### 8.13 Stores, careers, support and other external destinations

- **Help centre** links go to `support.gymshark.com` (FAQ, Track Your Order, Delivery Information, Returns Policy, Make A Return, Submit a Fake, Reviews Policy). Some support URLs redirect (locale prefixes, article slug changes) and resolve 200.
- **Careers** (`careers.gymshark.com`) redirects to `gymshark.com/pages/careers` (→ 200).
- **Stores**: `/pages/stores` (locator) and per-store pages under `/pages/stores/…` or `/pages/{store}`; some old store pages redirect (e.g. `nyc-pop-up` → `/`, `bicester-village` → `/pages/stores`).
- **Loyalty / app / student discount / discount terms** are CMS landing pages and legal pages under `/pages/…`.
- For ZFOR YOU, keep support/help, shipping, returns, size guide, contact and careers **internal** pages so every header/footer link resolves on your domain.

---

## 9. Image / picture slot matrix

| Component / page | Slot | Aspect | Source / responsive behaviour |
|---|---|---|---|
| Stage background | Full-bleed background art | 8:3 at source (measured 3840×1440); default stage full-bleed height `100dvh - USP` | 1 desktop + optional mobile asset; absolute fill `object-fit: cover`, `sizes=100vw`, Next responsive srcSet; gradient overlay 70% height at .3 opacity |
| Inline banner (1) | Hero | 3/4 mobile, 8/3 desktop | Separate mobile/desktop Contentful assets; fallback shared asset; `object-fit: cover` |
| Inline banner (2) | Hero | 1/1 mobile, 4/3 desktop | Same as above (home sale uses this) |
| Inline banner (3) | Hero | 1/1 mobile, 4/5 desktop | Same |
| Banner controls (video/carousel) | 3.2rem buttons bottom-right | — | White icons on `rgba(13,16,18,.15)` |
| Editorial card | Media | 16/9, 5/4, 1/1, **4/5 (home default, 1080×1350)**, 9/16 | Mobile/desktop assets; `object-fit: cover`; hover scale 1.02 |
| Editorial mobile grid | 2-column grid cells | 4/5 (image-medium) | 4px column gap, 16px row gap |
| Product card | Image strip | **4:5** (`padding-top: calc(5/4*100%)` or aspect-ratio) | 1–2+ images per product in horizontal snap strip; second image on swipe/scroll; `object-fit: cover`; placeholder `surface-subdued`; quick-add and wishlist overlays |
| Wishlist/quick-add overlay | top-right heart; quick-add bottom overlay | — | Touch targets ~3.2rem+ |
| Mega-menu featured tile | Tile media | **3:2** | 26.8rem wide desktop; overlay copy; tag top-left; CTA bottom-right |
| Cart empty view | Empty bag image | Intrinsic | Centered small illustration |
| PDP gallery | Main media | **4:5** each | 6 images in sample; mobile 100vw snap slides; desktop 50vw sticky gallery with vertical scroll, dynamic paired/full-width layout; zoom modal; video slides; placeholder/fallback `no-image` |
| PDP "Get The Look" / recs | Product card media | 4:5 | Product card component |
| Guide landing cards | Editorial/product media | 4/5 (editorial medium); product 4:5; ranked cards | Same card components; ranking badge over media |
| About image-text | Image block | Contentful asset, 50% desktop column | Mobile full-width above/below copy; `--reverse` alternates; reveal animation |
| Blog index card | Card image | Not extracted (article-post-card `img-container`) | Responsive card grid; tag/date overlay or below |
| Blog article | Hero image + in-body image grid rows | Not extracted (route-chunk CSS not downloaded) | 12 image wrappers in sample; captions; desktop row layout; mobile stacking |
| Search skeletons | Placeholder blocks | Matches product card | Shimmer animation while results load |
| Store/footer featured images | Store/featured images | Per content | Footer featured blocks (3) with image + label |

**Responsive image rules used site-wide:**

- Provide separate desktop and mobile crops for hero/banner/stage slots where composition changes; default object-position centre.
- Provide `srcSet` widths from small (≈82w/128w) to large (≈1920w/3840w) and `sizes` matching the slot (100vw for banners/stage; column fractions for cards).
- Lazy-load everything except the LCP hero image; use async decoding; fill with neutral `#dee0e3` placeholders; reserve aspect-ratio boxes to prevent CLS.
- Alt text: decorative background art uses empty alt; informative card/blog/PDP images require descriptive alt; `aria-label="product"` on product cards.

---

## 10. Motion, transitions and animation

### 10.1 Global conventions

- **181 `@keyframes`** were found across the two main CSS bundles (many are per-feature backdrop/slide/fade variants). CSS transitions dominate; JS handles menu, carousel, drawer state and observers.
- Transition duration distribution (occurrences): `.2s` 36, `.3s` 28, `.25s` 16, `.15s` 12, `.5s` 11, `.4s` 7, `.8s` 6, `1s` 6, `.75s` 5; most-used properties: `transform` (35), `all` (27), `opacity` (26), `background-color` (7); easings: `ease-in-out` (30), `ease` (27), `ease-out` (11), `ease-in` (6), `linear` (3). Custom curves are used for hero (`cubic-bezier(.4,0,0,1)`) and image-text reveals (`cubic-bezier(.42,0,.28,1)`).
- Animation duration distribution: `.4s` (78), `.2s` (39), `1.5s` (18), `.3s` (10), `2s` (8), `.25s` (5), `1s` (4), `.5s` (4), `1.2s` (2), `6s` (2), `25s` (2).
- `scroll-behavior: smooth` on `html`; `prefers-reduced-motion: reduce` disables the banner entrance and hover zoom (explicit CSS rules exist).

### 10.2 Named behaviours

| Feature | Behaviour | Timing / keyframes |
|---|---|---|
| Header transparency | Transparent over hero with forced white text/logo; on hover white bg + dark text; menu-open swaps accordingly | colour/background transitions; underline nav `.25s ease-out`; wrapper top/transform `.3s ease-in-out` |
| Header/USP | Sticky header; scroll collapses USP strip by offsetting wrapper; USP messages fade in/out | `header_fadeInFadeOut` (0% opacity 0 → 20–80% 1 → 99% 0 → none); wrapper `.3s ease-in-out` |
| Mega menu | Tier-1 panel + flyout sublists slide horizontally from right; backdrop fades in with blur (10–16px) | sublist `translateX(100%)` → 0; backdrop opacity/visibility; panel borders 1px |
| Mobile menu | Full-screen panel slides in from left (`left: -100%` → `0`) | immediate class toggle with slide positioning |
| Banner/stage content | Hidden (opacity 0, visibility hidden, translateY 12rem) then rises into place; CTA delayed 50ms; 4s failsafe reveals content if JS fails | `banner_banner-enter .8s cubic-bezier(.4,0,0,1) both`; CTA delay 50ms; `banner-failsafe .01s 4s forwards` |
| Stage marquee ("jumbo" text strip) | Oversized marquee text scrolling left; outlined duplicate marquee offset | `jumbo-hero_marquee`: left 100% → -100%, 25s linear infinite, negative delays (-10s / -5s desktop alternates); container 14rem high/14rem font mobile, 29rem high/25rem font ≥1223px; outline copy uses `-webkit-text-stroke: 2px` strong border |
| Editorial card hover | Image scales 1.02 | `transition: transform .2s ease-in-out` (only hover-capable, no reduced motion) |
| Image-text block reveal | Asset rises 21rem and fades in | `transition: all 1s cubic-bezier(.42,0,.28,1)`; `.animate` → opacity 1, translateY(0) |
| Product card image strip | Horizontal scroll-snap gallery on the card; second image revealed by swipe/scroll; scrollbars hidden | `scroll-snap-type: x mandatory`, `scroll-snap-align: start`, scroll-snap-stop always |
| Product card hover/quick-add | Quick-add slides in/appears; wishlist heart pulses/rotates; tags rotate if multiple | `quick-add_slide-in` from translateY(100%) + backdrop fade to rgba(0,0,0,.8); `animated-heart_pulse`, `wishlist-button_rotate`; `tags_tag-one`/`tags_tag-two` 3.1rem step cycle |
| Carousels | Horizontal snap scroll with arrow buttons; title + view all; active/disabled arrows | `scroll-snap-type: x mandatory`; arrow buttons toggle disabled at ends; buffer slide for end alignment; tab panels fade/swap |
| Tabs | Pill buttons with active border; content panel swaps | `transition: .15s` on tab styles; hidden panels removed from layout |
| Accordions | Chevron/plus icon rotates; content expands/collapses; footer native `<details>` | `[open] summary:after { transform: rotate(90deg) }`; JS panels animate height/expand state |
| Buttons/links | Underline sweep on buttons; 2px link underline; focus ring | `button_button-underline` keyframes: right 50% → width 0 → left 0 width 100% (1.2s linear); colour transitions 125ms on footer links; focus outline 1px accent |
| Modals/drawers | Backdrop fades to rgba(0,0,0,.8); panel slides from bottom (`translateY(100%)`) or side (`translateX(±100%)`); close uses mirrored keyframes | `modal_fade-in`, `modal_slide-in`, `modal_backdrop-in/out`, `mini-cart_slide-in/slide-up`, `quick-add_slide-in`, `bag-preview_*`, `review-modal_*`, `size guide`, `zoom-modal_*`, `signin-prompt_*` etc. |
| Mini-cart / bag preview | Slides in from right desktop / bottom mobile; backdrop dims | `mini-cart_slide-in` (translateX 100% → 0), `mini-cart_slide-up` (translateY 100% → 0), `backdrop-in` to rgba(0,0,0,.8) |
| Product promotion/ticker | Promo strip auto-scrolls | `product-promotion_scroll`: translate(0) → translate(calc(-100% - 1.2rem)) |
| Back-in-stock / loading | Button spinner; loading overlays | `back-in-stock-button_spin` 0→1turn; `button_spin`, skeleton shimmer `skeleton_shimmer` (rotate 45° + translateX 100%), per-component shimmer variants |
| Snackbox / toasts | Slide up + fade in; slide down on dismiss | `snackbox_snackbox-slide-up-in` (translateY(100%), opacity 0 → 0) and out variants |
| Low stock / alerts | Pulsing ring around low-stock indicator | `low-stock-alert_pulse-ring`: white 1.5px ring + 3px warning pulse |
| Image zoom | Cursor-follow zoom indicator; modal zoom | cursor-zoom-in/out pseudo icons (32rem circle, 18rem bars, plus rotates 90° on `.3s`), zoom modal animations |
| Hero multi-tier / header prompts | Tiered slide-up + fade-in; headers fade in/out | `multi-tier_slide-up` (translateY 10%, opacity 0 → 0, 1), `multi-tier_fadeIn`, `header_fadeInFadeOut` |
| Store/loyalty modules | Trust strip fade, membership IDs slide/fade, etc. | additional keyframes (`member-id_*`, `get-access-modal_*`, `opt-in-modal_*`) |

### 10.3 Keyframe examples (source values)

```css
@keyframes banner_banner-enter { 0% { opacity:0; transform:translateY(var(--fds-spacing-feature-removed)); } to { opacity:1; transform:translateY(0); } }
@keyframes banner_banner-failsafe { to { opacity:1; visibility:visible; transform:none; } }
@keyframes button_button-underline { 0% { left:auto; right:0; width:50% } 49% { left:auto; right:0; width:0 } 50% { left:0; right:auto; width:0 } to { left:0; right:auto; width:100% } }
@keyframes jumbo-hero_marquee { 0% { left:100% } to { left:-100% } }
@keyframes quick-add_slide-in { 0% { transform:translateY(100%) } to { transform:translateY(0) } }
@keyframes mini-cart_slide-in { 0% { transform:translatex(100%) } to { transform:translateX(0) } }
@keyframes modal_fade-in { 0% { opacity:0 } to { opacity:1 } }
@keyframes modal_slide-in { 0% { transform:translateY(100%) } to { transform:translateY(0) } }
@keyframes snackbox_snackbox-slide-up-in { 0% { transform:translateY(100%); opacity:0 } to { transform:translateY(0); opacity:1 } }
@keyframes skeleton_shimmer { to { transform:rotate(45deg) translateX(100%) } }
```

(All identified keyframes, including per-feature variants: button spin/pulsate, snackbox in/out, modal backdrop/slide/fade in/out, mobile-modal, back-in-stock, member-id, zoom-modal, paypal/shimmer, size loading, colour-swatches pulse, review filters/cards, review modal, collage modal, wishlist spin, skeleton, get-access, quick-look, get-the-look, generic modal, banner, jumbo marquee, sub-categories mobile, multi-tier, header fade, story-stream shimmer, download-file modal, coming-soon modal, story-telling fade, stock-prompts pulse, line-items rotate, shipping-message fade, tier-proximity bounce, mini-cart variants, discount-code rotate, single-size and cart-page rotate, bag-preview, hotspots, shop-the-look, opt-in, collection-card background/colour change, control-bar pulse, animated-heart pulse, remove-all, sign-in prompt, search-glow-up.)

---

## 11. Link-health / 404 audit

### Method

1. Collected every same-site `<a href>` from the fetched **home**, **collection**, **product** and **cart** HTML (header, nav, mega menus, footer, in-page content, product links, breadcrumbs, recommendations, etc.).
2. Collected every URL from `sitemap_pages_1.xml` and `sitemap_collections_1.xml`.
3. Deduplicated and normalised (strip fragments, ignore assets and external hosts): **1,340 unique same-site URLs**.
4. Requested each with a browser-like GET, following redirects up to fetch default, recording final URL, status, response size and error-page hints. Concurrency 8, 3 retries on network errors.
5. Rechecked the two 404s and three WAF-challenged URLs sequentially with full browser headers after cooldown.

### Results

| Category | Unique URLs | HTTP 200 (direct or after redirect) | HTTP 404 | Notes |
|---|---:|---:|---:|---|
| Links embedded in home, collection, product, cart pages | **330** | **330** | 0 | Union across 4 templates (home 237, collection 230, product 202, cart 165; overlaps). All header/nav/menu/footer links, product links, content links, support/careers links resolved to 200. |
| `sitemap_pages_1.xml` (118 unique) | 118 | 117 | **1** | 404: `/pages/emergency-service-and-nhs-discount`. |
| `sitemap_collections_1.xml` (1,031) | 1,031 | 230 verified 200 + 3 WAF-blocked samples rechecked 200 | **1** | 800 blocked by AWS WAF challenge (HTTP 202, 2,000-byte "Human Verification" page) during the bulk run — **not** 404s. 404: `/collections/bottoms-filter/womens` (redirects to `/bottoms/womens`, which 404s). |
| Fake/unknown path test | 1 | — | 1 (expected) | `/definitely-not-a-real-page-zfy-404-check` → HTTP 404, 3,894-byte custom 404 template. |
| Blog sitemap | 426 | not bulk tested | — | Blog index + first article fetched 200. |

**Confirmed 404s (2):**

1. `https://www.gymshark.com/pages/emergency-service-and-nhs-discount` → 404 (listed in pages sitemap; appears stale).
2. `https://www.gymshark.com/collections/bottoms-filter/womens` → redirects to `https://www.gymshark.com/bottoms/womens` → 404 (listed in collections sitemap; stale/legacy handle).

Neither 404 is linked from the audited home, collection, product or cart pages; both come from Gymshark's own XML sitemap. All 330 embedded links were healthy.

**Redirects observed (25 in the URL check; key examples):**

- `careers.gymshark.com` → `gymshark.com/pages/careers` (200).
- `support.gymshark.com/en-US/...` → locale-less / renamed support articles and categories (200), e.g. delivery-information, returns-policy, afterpay article slugs.
- Collection renames/merges: `joggers-sweatpants/mens` → `joggers/mens`; `hoodies-jackets`, `hoodies-jackets/mens`, `hoodies-jackets/womens` → `hoodies` variants; `outlet/mens` → `last-chance/mens`.
- Legacy pages: `pages/stores/nyc-pop-up` → `/`; `pages/stores/bicester-village` → `/pages/stores`; `pages/leana-deeb` → `/collections/leana-deeb/womens`; `pages/gymshark-training-app` → `/blog/category/fitness`; `pages/events/lift-london-as-seen-on` → `/collections/lift-looks`; `pages/stores/...` etc.
- Account routes (`/account`, `/account/login`, `/account/register`) → `uk.gymshark.com/pages/account-error?...rate%20limit...` (200 error page) **only in the automated environment** due to auth rate limiting. Not a 404; treat account verification as unconfirmed.

**External help links:** header/footer help links go to `support.gymshark.com` (separate Zendesk-like host; not part of the same-site count except those we included as `*.gymshark.com` and checked). For ZFOR YOU these must become internal pages (or a deliberately chosen support host that is fully populated).

**What "zero 404" means for ZFOR YOU:** the Gymshark audit proves the main navigation of a large store can be 100% healthy (330/330 embedded links), but also shows that sitemaps drift (2 stale 404s). The ZFOR YOU build should ship with:

- A canonical route registry for every internal link target.
- Redirects for every retired/renamed URL.
- A link gate (script/CI) that crawls rendered header/footer/content links and page routes and fails on any non-2xx.
- No placeholder anchors (`href="#"`) or links to unbuilt pages.

---

## 12. ZFOR YOU implementation blueprint (Shopify Dawn 16.2.0)

> This is a plan for the later build. No theme changes were made in the audit turn. Follow the existing My Shop / Atelier conventions and keep the theme editable; do not publish without permission.

### 12.1 Originality rules

- **Do not** import Gymshark logos, wordmarks, product photography, campaign art, marketing copy, product names, legal text or proprietary font files (Plaak Gymshark, SN Skandia, Druk Condensed Super, etc.).
- Use the **ZFOR YOU** wordmark (original artwork) and original copy for all modules. Gymshark navigation labels in this document are structural examples only (e.g. Women/Men/Collections/About/Journal).
- Use open/owned fonts with similar roles: a heavy condensed display face (e.g. Anton / Bebas Neue / Archivo Black / Oswald as approved) and a neutral UI sans (e.g. Inter / Archivo / Roboto / Montserrat), with system fallbacks. Avoid any font whose licence does not clearly permit commercial web use.
- Imagery: generate or licence original ZFOR YOU photography/art with releases; no third-party logos or brand marks visible (earlier stock candidates were rejected for visible brand logos). Define banner/editorial/product aspect crops in the asset pipeline.

### 12.2 Token layer

Create a single token block in the theme's stylesheet (or a dedicated asset loaded by `layout/theme.liquid`) scoped to the storefront, e.g. `:root` / `.zfy`:

```css
:root {
  /* colour */
  --zfy-surface-default: #ffffff;
  --zfy-surface-subtle: #f4f5f6;
  --zfy-surface-subdued: #dee0e3;
  --zfy-surface-inverse: #0d1012;
  --zfy-accent: #c8ff00;            /* original ZFOR YOU volt accent, replaces Gymshark blue */
  --zfy-border: #dee0e3;
  --zfy-border-strong: #0d1012;
  --zfy-text: #0d1012;
  --zfy-text-muted: #6f7479;
  --zfy-text-disabled: #bec2c6;
  --zfy-text-inverse: #ffffff;
  --zfy-sale: #dc0428;
  --zfy-positive: #009966;
  --zfy-warning: #f5a70a;
  /* spacing */
  --zfy-space-2: .2rem;  --zfy-space-4: .4rem;  --zfy-space-8: .8rem;
  --zfy-space-12: 1.2rem; --zfy-space-16: 1.6rem; --zfy-space-24: 2.4rem;
  --zfy-space-40: 4rem;  --zfy-space-64: 6.4rem; --zfy-space-80: 8rem; --zfy-space-120: 12rem;
  /* radii & layout */
  --zfy-radius-sm: 2px; --zfy-radius: 4px; --zfy-radius-lg: 8px; --zfy-radius-pill: 5rem;
  --zfy-page-margin: 1.6rem; --zfy-max-width: 3000px; --zfy-container: 140rem;
  --zfy-header-h: 7.6rem; --zfy-usp-h: 4.8rem;
  /* type */
  --zfy-font-display: "Anton", "Arial Narrow", sans-serif; /* replace with approved display font */
  --zfy-font-body: "Inter", "Helvetica Neue", Arial, sans-serif; /* replace with approved UI font */
  --zfy-display: 800 clamp(3.2rem, 2.64rem + 1.5vw, 4rem)/.9 var(--zfy-font-display);
  --zfy-title: 800 clamp(2.4rem, 2.12rem + .75vw, 3.2rem)/.9 var(--zfy-font-display);
  --zfy-heading: 500 clamp(1.8rem, 1.73rem + .19vw, 2rem)/.94 var(--zfy-font-display);
  --zfy-body: 400 1.4rem/1.4 var(--zfy-font-body);
  --zfy-body-bold: 700 1.4rem/1.4 var(--zfy-font-body);
  --zfy-meta: 400 1.2rem/1.3 var(--zfy-font-body);
  --zfy-meta-bold: 700 1.2rem/1.3 var(--zfy-font-body);
  --zfy-ease-out: cubic-bezier(.4, 0, 0, 1);
}
@media (min-width: 1024px) {
  :root { --zfy-page-margin: 4rem; }
}
html { font-size: 62.5%; scroll-behavior: smooth; scroll-padding-top: 8.5rem; }
@media (min-width: 1024px) { html { scroll-padding-top: 13.7rem; } }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

Dawn specifics to check when the build starts: Dawn's own `base.css` variables and root font sizing; scope ZFOR YOU overrides so Dawn's default header/footer/sections remain usable, and keep the theme editor schema intact. The existing My Shop theme uses `assets/atelier.css` / `assets/atelier.js` and `sections/atelier-*.liquid`; extend that pattern instead of adding a parallel framework.

### 12.3 Section inventory mapped to Dawn

| Gymshark module / pattern | ZFOR YOU Dawn implementation |
|---|---|
| Announcement + USP strip | Announcement bar / custom `zfy-usp-bar` section; selected via section groups; timer-based message fade (respect reduced motion, pause on hover/focus, manual controls for accessibility) |
| Header + mega menu (tiered panels, featured tiles) | Custom `sections/zfy-header.liquid` (or extended Dawn header) + `snippets/zfy-mega-menu.liquid`; nav driven by Shopify menus; 30rem panels, 3:2 featured tiles, 30rem nested lists; transparent variant on hero pages via template/section setting; sticky behaviour |
| Footer (inverse, accordions, legal/social/payment/region) | `sections/zfy-footer.liquid` / footer group; dark surface; 4-column desktop, accordion columns mobile; region/language only if actual storefronts exist |
| Stage / hero banner | `sections/zfy-hero-stage.liquid`: announcement, background media (desktop/mobile), rich text, 1–3 inline CTA banners, gradient, alignment, entrance animation with reduced-motion fallback and CSS-only no-JS visibility fallback |
| Product carousel ("Best of sale") | `sections/zfy-product-carousel.liquid`: collection picker, product limit, 5-up desktop snap carousel / mobile horizontal snap; uses reusable `snippets/zfy-product-card.liquid` |
| Product grid (collection/search) | Dawn `main-collection-product-grid` / `main-search` customized with `zfy-product-grid` CSS (2/3/4/5 columns) and `snippets/zfy-product-card.liquid`; facets preserved from Dawn search & discovery app |
| Editorial/content carousel with tabs | `sections/zfy-editorial-carousel.liquid`: blocks per tab panel and per card (image, title, text, link, CTA, image aspect), pill tabs, desktop 4-up snap; mobile 2-col grid with 4/5 cards |
| "Your edit" / personalised rail | `sections/zfy-your-edit.liquid` (editorial/brand block) + recommendation section driven by a collection or search-recommendations app if available; never leave an empty personalised rail |
| Keep shopping for | Optional recommendations section; hide automatically when there is no data |
| SEO category block | `sections/zfy-seo-links.liquid` with menu/collection blocks; semantic heading + link columns |
| Image-text blocks (About) | `sections/zfy-image-text.liquid`: alternating media/copy rows, 130rem container, scroll-reveal asset animation (IntersectionObserver + reduced-motion + visible fallback) |
| PDP gallery + info | Dawn `main-product` extended: `snippets/zfy-product-gallery.liquid` (mobile snap; desktop 50vw sticky vertical gallery, 4:5 media, zoom modal), product info blocks (tags, title, price/compare, swatches, size chips with sold-out/restock, add-to-bag, payment badges, USP, delivery check, get-the-look, share, accordions) |
| Reviews / rating | Use installed reviews app or Dawn metafields; star summary, review cards, distribution bars, modal; style to tokens |
| Quick-add, mini-cart, drawers, modals | Dawn `quick-add` and `cart-drawer` customized to slide-up/side-in with backdrop; a shared `zfy-sheet` pattern; keep focus trapping/ESC/scroll lock/aria from Dawn where possible |
| Cart page | Dawn `main-cart` styled with progress steps, empty state (original illustration/icon, CTA to Women/Men collections), line items, summary |
| Blog index/article | Dawn `main-blog` styled with category chips, featured list, latest list + pagination/load-more (prefer real pagination for zero dead states), newsletter form; article template with hero, TOC, rich text, image grid, FAQ accordions, author/related articles |
| Search | Dawn `main-search` with custom styling; skeletons during predictive search optional; empty state with suggested links that resolve |
| 404 | Dawn `main-404` customized with large 404, headline, short line, "Back to home"; must return 404 status |
| Policies / generic pages | Shopify policy pages or `page` templates with a `zfy-rich-text` section; consistent typography, back-to-top; original legal copy |
| Account/auth/wishlist | Only expose links to pages that exist. Use Shopify customer accounts templates (`customers/login`, `register`, `account`, `addresses`, `order`) styled with tokens; wishlist requires an app or a metafield-based implementation before a header link is shown |
| Guides/campaign landing pages | `page.zfy-guide.json` template or a flexible `zfy-landing` section stack using hero, ranked product carousel, editorial cards, rich text, banners |

### 12.4 Route map and zero-404 gate

Recommended ZFOR YOU page inventory (every entry must exist before its link is exposed):

**Storefront routes**

- `/` — home
- `/pages/women`, `/pages/men` (or `/collections/women`, `/collections/men`; choose one canonical and redirect the other) — gender landing pages
- `/collections` and collection handles: `women`, `men`, `accessories`, `leggings`, `tops`, `shorts`, `hoodies`, `joggers`, `sale`, plus sub-handles `/women` and `/men` where used; every header/menu product link points to an existing collection or product
- `/products/{handle}` — every product linked from cards, search, recommendations, guides and quizzes must exist; shared handles are canonical and colour/style variants are query params or distinct products, never dead URLs
- `/search` (and `/search?q=`)
- `/cart`
- `/blogs/journal` (blog index) + `/blogs/journal/{article-handle}` and category/tag if shown (Dawn blog handles)
- `/pages/about`, `/pages/help` (or `/pages/faq`), `/pages/shipping`, `/pages/returns`, `/pages/size-guide`, `/pages/contact`, `/pages/sustainability`, `/pages/accessibility`, `/pages/careers`, `/pages/student-discount`, `/pages/loyalty`, `/pages/stores` (if stores are real; otherwise omit the link), `/pages/privacy`, `/pages/terms`, `/pages/cookies`, `/pages/refund-policy` (Shopify policies if available)
- `/pages/guides/leggings` and other guide pages only once built
- Seller/legal: `/policies/privacy-policy`, `/policies/terms-of-service`, `/policies/refund-policy`, `/policies/shipping-policy` (Shopify policy routes — choose one canonical set and link to it consistently)
- Account: `/account`, `/account/login`, `/account/register`, `/account/addresses`, `/account/orders` only after customer accounts are enabled and templates exist; `/cart` must not link to login unless login exists
- `/pages/404` is not needed as a URL, but a test path must return the themed 404 with status 404
- Password page (`/password`) and gift card (`/gift_cards/{id}`) templates should exist for completeness

**Redirect map (Shopify URL Redirects, or meta refresh fallback if not available):**

- Every retired handle (renamed collection/product/page, old campaign URLs) → 301 to nearest live equivalent.
- Legacy paths from any previous theme version (`/pages/...`, `/collections/...`) → 301 if they were ever public.
- Trailing slash/case normalisation via canonical URLs; no redirect chains longer than 1 hop.

**Automated gate before launch (and after each content change):**

1. Start a local dev/preview server or use a link crawler against the published preview URL.
2. Crawl all internal anchors from home, all top-level pages, every collection, every product, blog index/article, account template, cart, search, 404 and footer/header menus; record status after redirects.
3. Fail if any internal link returns 4xx/5xx, redirects to an unrelated page, or points to `#`/empty href.
4. Verify the XML sitemap includes only live 200 URLs (exclude redirects and 404s); verify `robots.txt` points to the sitemap.
5. Run the same check against mobile and desktop navigation markup (menus can differ).

### 12.5 Asset pipeline and picture slots for ZFOR YOU

- Produce original desktop/mobile crops for: hero stage (wide 8:3 art, safe-zone for text), inline banner 1/2/3 ratios, editorial 4:5 (and optional 16:9, 5:4, 1:1, 9:16), blog cards, PDP 4:5 gallery (6+ images per product recommended, plus optional video), mega-menu featured tiles 3:2, About image-text assets, and 404/empty-state illustrations.
- Use Shopify CDN responsive images (`image_url: width: …`, `srcset`, `sizes`), explicit `width`/`height` or aspect-ratio wrappers, `loading="lazy"` except first hero image, and `fetchpriority="high"` on the LCP hero.
- Ensure every content-managed image has required alt text; decorative art gets empty alt. No orphan slots: if a slot is empty, the card/module hides cleanly.
- Avoid baking text into raster images; keep banner copy as live HTML so it scales, animates and remains accessible/localisable.

### 12.6 Motion implementation rules

- Implement with CSS transitions/keyframes and small vanilla JS in `assets/zfy.js` (or `atelier.js`): IntersectionObserver for hero/image-text reveals; scroll/tap snap for carousels (native overflow scroll + CSS scroll-snap; JS only for arrow buttons/active states); header sticky/transparent class toggling; menu/drawer open state with focus trap; tab/accordion toggles; quick-add/mini-cart via Dawn's existing cart endpoints where possible.
- Timings: UI feedback .15–.3s; hover image zoom .2s; large reveals .8s (hero) and 1s (image-text); marquee 25s linear for jumbo strip (use sparingly; avoid on core shopping UI); drawer/modals .3–.4s. Use `cubic-bezier(.4,0,0,1)` for hero rise.
- Respect `prefers-reduced-motion: reduce` for all transforms, autoplay, marquee and smooth scrolling; provide visible static states when JS fails (CSS fallback for `data-entrance` like Gymshark's failsafe).
- Do not auto-advance carousels; Gymshark's observed carousels are manual (arrows/swipe/drag). Keep focus-visible outlines (1–2px accent) and adequate hit targets (≥44px mobile).

### 12.7 QA checklist for the build

- [ ] Tokens load once; no hard-coded hex values inside sections (except deliberate theme tokens).
- [ ] Breakpoints verified at 375, 390, 768, 1024, 1280, 1440, 1920 widths (real visual pass, not only CSS review).
- [ ] Header: transparent-on-hero pages, solid otherwise; hover/menu states; keyboard navigation through mega menu; ESC closes; mobile off-canvas traps focus and locks scroll; skip-to-content link present.
- [ ] USP bar respects reduced motion and does not cause layout shift at scroll.
- [ ] Product grid columns 2 / 3 / 4 / 5 at the four breakpoints; card media 4:5 with no CLS; title clamps at 2 lines; sale/comparison prices accessible.
- [ ] Product card: second-image scroll, quick-add for sold-out products disabled with clear state, wishlist toggle, keyboard focus, touch swipe.
- [ ] Carousels: arrows disable at ends, snap correctly, keyboard/scroll accessible, 4/5 visible slides per breakpoint, no hidden scrollbar breaking mouse users.
- [ ] PDP: gallery mobile snap and desktop sticky layout; zoom modal trap/ESC; variant changes update price/media/availability and URL where Dawn supports it; add-to-bag works for all sizes; size guide opens and closes; sticky mobile add-to-bag does not overlap footer/chat.
- [ ] Cart: empty and filled states; quantity updates; mini-cart drawer; discount/error messages announced to assistive tech; checkout link valid.
- [ ] Footer: accordions on mobile (native `<details>` accessible), region/language only if functional, payment icons match real providers, legal routes exist.
- [ ] Blog: pagination/load-more never dead-ends; article TOC anchors exist; image grids responsive; accordions accessible.
- [ ] 404 returns HTTP 404 and contains at least two working recovery links (home, shop).
- [ ] Forms (newsletter, contact, back-in-stock) have labels, validation, success/error states and real endpoints; no fake submits.
- [ ] Reduced-motion pass; no autoplay video with sound; contrast checks for muted text on white and white text on overlays.
- [ ] Link gate is green: zero 4xx/5xx internal links across header/footer/nav and all page templates; sitemap contains only 200 URLs; redirects single-hop.
- [ ] No Gymshark assets/copy/fonts present anywhere in theme files or content.

---

## 13. Appendix

### 13.1 Measured evidence summary

- Root font size: 62.5% (`html, body`); body font 1.4rem/1.4.
- Page margin: 1.6rem mobile / 4rem ≥1024px; content max-width 3000px; editorial/image-text containers 130rem (140rem ≥1920px).
- Header: 7.6rem (76px) tall; wrapper grid `1fr max-content 1fr`, padding 4rem; logo 10rem × 1.8rem; actions 4.4rem; USP strip 4.8rem.
- Scroll padding: 8.5rem mobile / 13.7rem ≥1024px.
- Mega menu: 30rem tier-1/flyout lists, panel height `calc(100vh - 7.6rem)`, featured tile 26.8rem wide / 3:2, backdrop blur 1.6rem at 30% black.
- Product grid: 2 columns base, 3 ≥768, 4 ≥1024, 5 ≥1440; gap row 2.4rem, column .4rem.
- Product card image: 4:5 with snap gallery; details padding-top 1.6rem (2.4rem ≥1440); title 2-line clamp.
- Editorial card media: 4/5 home default; options 16/9, 5/4, 1/1, 4/5, 9/16; content top padding 1.6rem, gap .8rem; hover 1.02 at .2s.
- Banner aspects: default 2/3 mobile / 8/3 desktop; inline count 1 = 3/4 & 8/3; count 2 = 1/1 & 4/3; count 3 = 1/1 & 4/5; full-bleed stage = `100dvh - USP`.
- Banner content padding: 12rem 1.6rem 1.6rem mobile; 12rem 4rem 4rem ≥1024px; inner copy max-width 40rem; gradient 70% height, .3 opacity.
- PDP: information column 32.5rem ≥768 / 41rem ≥1024; gallery 50vw sticky top 10rem, viewport height minus 10.4rem; 6 images; 53 recommendation cards in sample.
- Home: 11 modules; 20 product cards; 74 editorial-card instances (mobile duplicate grids included); 119 images; 172 header anchors; 51 footer anchors.
- Collection sample: 60 product cards; 120 card images.
- Guide sample: 70 product cards, 40 editorial card instances, 10 ranked top-10 cards.
- Blog: 386 articles at audit; sitemap 426 URLs; article sample 12 image wrappers, 6 FAQ accordions, TOC + right column.
- Keyframes: 181 unique keyframe names across bundles; transition durations concentrated at .2s/.3s/.25s/.15s; main custom curves `cubic-bezier(.4,0,0,1)` and `cubic-bezier(.42,0,.28,1)`.
- Link audit: 1,340 unique same-site URLs; 330/330 embedded page links 200; 2 confirmed 404s (sitemap-only); 800 collection URLs WAF-blocked (3/3 spot-checked 200); blog sample pages 200.

### 13.2 Home module quick tree

```
/
└─ main#MainContent[data-testid=home-page].page_page-container--transparent-header
   ├─ 0  stage (sale-traffic-funnel)                  bg 3840×1440 + announcement + 2 banners (4/3 desktop, 1/1 mobile)
   ├─ 1  webProductBlockCarousel   BEST OF SALE (Womens)   10 products, 5 up
   ├─ 2  webProductBlockCarousel   BEST OF SALE (Mens)     10 products, 5 up
   ├─ 3  webYourEditBlock          Welcome to your edit
   ├─ 4  contentBlockCarousel      WOMEN'S SALE            4 cards (4:5), 2-col mobile / 4-up desktop
   ├─ 5  contentBlockCarousel      MEN'S SALE              4 cards
   ├─ 6  contentBlockCarousel      POPULAR RIGHT NOW       tabs: Women(4), Men(4)
   ├─ 7  contentBlockCarousel      How do you train?       tabs: Women(4), MEN(4)
   ├─ 8  webKeepShoppingFor        personalised rail
   ├─ 9  contentBlockCarousel      WAIT THERE'S MORE…      tabs: Guides(3), Trending(5), Training(4), Apps(1)
   └─ 10 webSeoBlock                4 SEO categories
```

### 13.3 Component/CSS class prefixes (useful search keys)

`header_*`, `logo_*`, `navigation_*`, `menu-item_*`, `menu-backdrop_*`, `featured-tiles_*`, `stage-block_*`, `banner_*`, `media_*`, `editorial-card_*`, `content-carousel_*`, `grid_*`, `mobile-grid_*`, `carousel_*`, `tabbed-carousel_*`, `product-carousel-block_*`, `product-card_*`, `product-card-scrollable-images_*`, `product-price_*`, `quick-add_*`, `wishlist-button_*`, `animated-heart_*`, `tags_*`, `tag_*`, `colour-swatches_*`, `pdp-colour-swatches_*`, `pdp_main__rR2_6`, `image-gallery_*`, `image-index-slider_*`, `product-information_*`, `product-information-tabs_*`, `accordion_*`, `tabs-new_*`, `button_*`, `size_*`, `size-selector_*`, `filtering-and-pagination_*`, `filter-groups_*`, `filter-item_*`, `quick-filter_*`, `radio-filter_*`, `colour-filter-item_*`, `size-filter_*`, `product-grid_grid__AHrXg`, `pagination_*`, `footer_*`, `navigation_accordion___UvuD`, `image-text-block_*`, `rich-text-copy_*`, `article-post-card_*`, `article-header_*`, `right-column-article_layout_*`, `table-of-contents_*`, `image-grid_*`, `top-10-product-carousel_*`, `article-you-might-like_*`, `empty-view_*`, `cart-page_*`, `progress-bar_*`, `mini-cart_*`, `bag-preview_*`, `snackbox_*`, `skeleton_*`.

(The hash suffix after `__` changes between builds; use the prefix before `__` for robust selectors. Gymshark class names are cited only for traceability — reimplement with ZFOR YOU naming.)

### 13.4 Open items for a later pass (not required for this audit)

- Visual capture of desktop/mobile breakpoints for exact spacing/colour verification.
- Account, wishlist, filled cart, checkout entry and search results after hydration.
- Blog article image-grid CSS/aspect ratios from route-level stylesheet chunks.
- Individual verification of remaining WAF-blocked collection URLs (can be done slowly post-launch with a browser-driven link crawler).
- Google PageSpeed/Lighthouse measurements and accessibility audit (not part of this structural audit).

---

*End of audit. No Gymshark assets were added to the repository. This document is intended as an internal structural reference for building ZFOR YOU with original brand assets and content.*
