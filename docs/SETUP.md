# Atelier theme setup

This theme is built on Dawn 16.2.0 for the My Shop store for dresses, care items, skincare, body care, clothing, bras and panties. The theme files are at the repository root. The working branch is `development`.

The theme was built and checked locally. It has not been uploaded to, previewed in, or published to a Shopify store.

## 1. Preview the theme

From the repository root, run:

```bash
shopify theme dev --store your-store.myshopify.com
```

To upload it as an unpublished theme, run:

```bash
shopify theme push --unpublished --store your-store.myshopify.com
```

You can also upload a zip of the theme in Shopify admin under **Online Store → Themes → Add theme → Upload zip file**. Do not publish the theme until the content, collections and menus below are ready.

The custom files are:

- `assets/atelier.css`, `assets/atelier.js`, `assets/fit-calculator.js`
- `sections/atelier-*.liquid`, `sections/category-nav.liquid`, `sections/product-sticky-buy.liquid`
- `snippets/atelier-size-guide-content.liquid`, `snippets/atelier-size-guide-drawer.liquid`
- `templates/page.*.json`, `templates/product.*.json`
- `sections/header-group.json`, `sections/footer-group.json`, `config/settings_data.json`

## 2. Create collections

Create these seven collections and use these exact handles:

| Menu label | Collection title | Handle |
| --- | --- | --- |
| Dresses | Dresses | `dresses` |
| Care Items | Care Items | `care-items` |
| Skincare | Skincare | `skincare` |
| Body Care | Body Care | `body-care` |
| Clothing | Clothing | `clothing` |
| Bras | Bras | `bras` |
| Panties | Panties | `panties` |

The category bar in the header finds collections by handle. It uses the collection URL when the collection exists. If a collection is missing, it falls back to the link set in the block, such as `/collections/dresses`. Create the collections before you publish.

Use the default `collection` template for these collections. You can edit the collection banner text in the theme editor.

The Dresses and Care items pages show products from the `dresses` and `care-items` collections. If a collection is empty or missing, that product row stays empty until you create the collection and add products.

## 3. Create pages and assign templates

Create eight pages. Use the suggested handles below so the links work.

| Page | Suggested handle | Template to assign |
| --- | --- | --- |
| About | `about` | `page.about` |
| Dresses | `dresses` | `page.dresses` |
| Care items | `care-items` | `page.care-items` |
| Care guide | `care-guide` | `page.care-guide` |
| Shipping & returns | `shipping-returns` | `page.shipping-returns` |
| FAQ | `faq` | `page.faq` |
| Size & fit guide | `size-guide` | `page.size-guide` |
| Contact | `contact` | `page.contact` |

In Shopify admin, open the page, go to **Theme template** and choose the matching template.

The home page uses `templates/index.json`. The shop landing page is at `/collections`. It has a heading, category tiles and the full collection list.

The Dresses and Care items pages use a featured collection section. They look best after you create the `dresses` and `care-items` collections and add products. You can change the sections and text on each page in the theme editor.

The footer links use `shopify://pages/about`, `shopify://pages/care-guide`, `shopify://pages/shipping-returns`, `shopify://pages/size-guide`, `shopify://pages/faq` and `shopify://pages/contact`. If you use different handles, update the links in **Theme editor → Footer → Help links**.

The contact page uses the standard Dawn contact form. Check that the store email address that receives messages is correct. The footer newsletter uses Shopify’s customer form; configure double opt-in or privacy settings as needed for your market.

## 4. Assign product templates

Four product templates are included:

- `product` – the default for general products.
- `product.skincare` – adds the Ingredients and How to use sections.
- `product.bra` – adds the fit callout and the size guide drawer.
- `product.panties` – adds the fit callout, size guide drawer and fit notes.

In the product editor, choose the template on the right side under **Theme template**.

Set up product options before launch. For bras, use band and cup options such as `32B`, `32C`, `34B`. For panties, use letter sizes such as `XS` to `2XL`. The theme does not enforce option names.

The custom product templates do not show star ratings, review counts or dynamic checkout buttons.

## 5. Add product metafields

The skincare Ingredients and How to use sections use two product metafields:

- Namespace: `custom`, key: `ingredients`
- Namespace: `custom`, key: `how_to_use`

In Shopify admin, go to **Settings → Custom data → Products → Add definition**. Use a multi-line text field or a rich text field. The theme renders both with Shopify’s `metafield_tag` filter.

Behaviour:

- If `custom.ingredients` has content, the Ingredients section shows it and hides the optional manual blocks.
- If `custom.how_to_use` has content, the How to use section shows it and hides the optional manual steps.
- If a metafield is empty, the section uses its manual blocks. If the blocks are empty too, the section stays hidden on the storefront. In the theme editor, a hint explains what to add.
- You can add the sections to other product templates in the theme editor if needed.

Avoid medical or outcome claims in ingredient and usage text. Describe what a product is and how to use it.

## 6. Edit the size tables and review the fit guide

The fit guide appears on the Size & fit guide page and in the drawer on bra and panty product templates.

The bra calculator uses inches or centimetres. It rounds the underbust to the nearest even band and estimates a starting cup size from the difference between the bust and band. It also shows sister sizes. It is a starting point, not a guarantee of fit.

The bra cup table, sister-size table and panty size table are editable in the theme editor. Go to **Online Store → Themes → Customise → Theme settings → Size guide tables**.

How to edit a table:

- Write one row on each line.
- Separate columns with a vertical bar (`|`).
- The first line is the header row.
- Leave a table empty to hide it.
- Change the captions and the note under the tables as needed.

The same tables appear on the size guide page and in the size guide drawer. Update them when your supplier or size chart changes. Sizes can differ between suppliers, styles and cuts. Keep the note under the tables clear so customers know the table is a starting point.

The calculator logic is in `assets/fit-calculator.js`. Run its tests from the repository root:

```bash
npm test
```

## 7. Customise the home page

Open the theme editor and select **Customise** on the home page. The home template includes:

- Hero with optional image and two buttons.
- Category tiles for the seven collections or custom links. Each tile can use an image or the built-in CSS artwork.
- Featured collection or product grid.
- Values row with four short points.
- Care guide preview with three cards and a link to the Care guide page.
- Editorial split section.
- Three-step routine section.
- Callout band with the size guide button (or a link to another page, such as Contact).
- Footer.

Most text, colours, links, images and visibility switches are editable in the theme editor. The hero, category tiles and editorial section fall back to CSS artwork when no image is selected. Add your product and campaign photos before launch.

The Dresses, Care items, Care guide and Shipping & returns pages use the same sections: page heading, care guide, values row, callout band and shipping and returns. Edit their text, cards and links in the theme editor. The care guide cards have a small label, a title, text and one tip per line.

The theme palette is set in **Theme settings → Colours**:

- Milk `#F7F4F1`
- Rosewater `#EADFE0`
- Plum `#2E2228`
- Mulberry `#6B3F52`
- Blush `#C88779`
- Sage `#73806B`
- Sage pale `#DDE3D5`

Fonts are Newsreader for headings and Manrope for body text. If the font handles are not available in a store, select the fonts again in **Theme settings → Typography**.

## 8. Header and footer menus

The header is the Dawn header with its main menu left empty. The separate **Category bar** section under the header holds Dresses, Care Items, Skincare, Body Care, Clothing, Bras and Panties. With no main menu set, Dawn does not show the hamburger or desktop menu links.

The footer is the custom **Atelier footer** section. Its Shop column shows the seven default category links unless you choose a menu. Its Help column shows About, Care guide, Size & fit guide, Shipping & returns, FAQ and Contact from the section settings.

## 9. Set shipping times and the returns policy

This is a dropshipping store that uses DSers. Do not promise fast delivery or easy returns in your store text.

The **Shipping and returns** section is included on all product templates, on the FAQ page, on the Shipping & returns page, and on the Dresses and Care items pages. It has two clearly marked panels:

- **Shipping times** shows editable time rows and a note that the times are estimates, not guarantees.
- **Returns policy** is a clearly marked placeholder. Replace it before you publish the store.

The default shipping times are cautious examples. They are not promises. Change the rows to match the suppliers and warehouses you use. Tell customers that times can change by product, supplier, destination, public holidays and customs checks.

To finish the returns policy:

1. Write your final returns policy in Shopify admin under **Settings → Policies → Return and refund policy**.
2. In the theme editor, open the **Shipping and returns** section.
3. Change the small label from **Returns policy placeholder** to **Returns**.
4. Replace the placeholder text with a short summary of your real policy and link to the full policy if needed.
5. Repeat these changes on each product template, the FAQ page, the Shipping & returns page, and the Dresses and Care items pages. Each page has its own copy of this section.

The footer shows store policies when they exist. Check the FAQ return answers too. They should match your final policy.

Product pages and product cards use consistent frames with `contain`, so supplier photos with different shapes are not cropped. Add clear photos where you can, and replace poor or confusing images before launch.

## 10. Launch checks

- Check every collection handle and menu link (seven collections).
- Check the eight pages and their templates, plus `/collections`.
- Check each product template and metafield.
- Review the care guide cards against your supplier labels and garments.
- Check the size guide tables against your supplier and garments.
- Replace the returns policy placeholder and review every shipping time.
- Add real product, collection and campaign images.
- Fill in store policies in Shopify admin. The footer shows policies when they exist.
- Connect a social media menu if you want social icons in the footer.
- Test the cart, search, contact form, newsletter signup and product purchase flow on a real device.
- Test keyboard use in the header, size drawer, calculator and footer.
- Review the theme in the Shopify theme editor before publishing.

## 11. ZFOR YOU storefront (header, footer, home)

The ZFOR YOU layer runs on the same theme as Atelier. It has its own files:

- `assets/zfy.css`, `assets/zfy.js`
- `sections/zfy-usp-bar.liquid`, `sections/zfy-header.liquid`, `sections/zfy-footer.liquid`
- `sections/zfy-hero-stage.liquid`, `sections/zfy-product-carousel.liquid`, `sections/zfy-editorial-carousel.liquid`, `sections/zfy-image-text.liquid`, `sections/zfy-seo-links.liquid`
- `snippets/zfy-icons.liquid`, `snippets/zfy-mega-menu.liquid`, `snippets/zfy-product-card.liquid`, `snippets/zfy-editorial-card.liquid`

The header and footer groups (`sections/header-group.json`, `sections/footer-group.json`) and the home template (`templates/index.json`) now use these sections. Other pages (product, collection, Atelier pages) still use their existing templates.

### Fonts

`layout/theme.liquid` loads Anton (headings) and Inter (body text) from Google Fonts. The ZFOR YOU colours, spacing and type sizes are set in `assets/zfy.css` under `:root` as `--zfy-*` tokens. Change the main colour, the accent, the spacing or the radii there.

### Menus

1. In Shopify admin, go to **Content → Menus**.
2. Create a menu, for example **Main menu**, with top-level items and sub-items. A top-level item with sub-items opens the mega menu on desktop and an accordion on mobile.
3. Create a menu for each footer column if you want custom links.
4. In the theme editor, open **Header → ZFOR YOU header** and choose the main menu. If it is empty, two fallback links show (Shop all, Collections).
5. Open **Footer → ZFOR YOU footer** and choose the three column menus. If a menu is empty, the footer shows safe fallback links to existing pages and collections.

### Mega menu tiles

In **Header → ZFOR YOU header**, add **Mega menu tile** blocks. Set **Menu title to show under** to the exact title of a top-level menu item. Add an image (3:2 works best), a title and a link. Tiles without an image show a dark tile with the title.

### USP bar

In **Header → ZFOR YOU USP bar**, edit up to five messages. Each message can have an optional link. When there are two or more messages, they rotate every 4.5 seconds and pause on hover or focus. They do not rotate when the visitor has reduced motion on.

### Home page

`templates/index.json` has these sections, in order:

- **ZFOR YOU hero stage** – full-height hero with an optional desktop image, mobile image, heading, text, two buttons and up to three banner tiles. With no image, a built-in dark artwork shows.
- **ZFOR YOU product carousel** – products from a collection (All products by default), with quick add.
- **ZFOR YOU edit carousel** – cards with optional tabs. Cards with the same **Tab label** share one tab. Leave all labels blank for no tabs.
- **ZFOR YOU image with text** – image or built-in artwork with text, a button and light, grey or black background.
- **ZFOR YOU edit carousel (Guides / Help)** – the same card carousel with two tabs.
- **ZFOR YOU link grid** – a 2-column (mobile) or 4-column (desktop) grid of links to pages.

All text, images, links and spacing are editable in the theme editor. Home section links point to `shopify://collections/all`, `shopify://collections` and the existing pages (`about`, `size-guide`, `care-guide`, `shipping-returns`, `faq`, `contact`). Change them if your handles differ.

### Before launch

- Assign a main menu in the header and menus in the footer.
- Add images to the hero, banner tiles, editorial cards and the image-with-text section.
- Check that the All products collection has products. If the store has none, the product carousel stays empty.
- Review the home page, header and footer in the theme editor and on a phone.

## 12. Development checks

```bash
npm test
shopify theme check
```

`npm test` runs the fit-calculator tests. `shopify theme check` inspects Liquid, JSON and theme structure. At handover it reports 0 errors and 27 warnings, all from unchanged Dawn files.
