# Model portfolio

Static Astro, TypeScript and plain CSS. The visual system uses the original cream/brown Commercial palette and near-black/off-white Fashion palette, with self-hosted Open Sauce One body text and Prata display headings inspired by `assests/Kunjal Daga.pdf`. The PDF uses Higuen for display text; Prata is the Fontsource-compatible substitute until licensed Higuen webfont files are supplied. All model information is bracketed seed content; the Commercial entry and Fashion collection use supplied photographs; the remaining portfolio images are locally generated gray placeholders.

Use Node 22.23.4 or later. Run `npm install`, then `npm run dev`. Build with `npm run build`; publish only `dist/`. The previous React source and original media are archived in `.legacy/` and must never be published.

## Owner setup

Edit `src/content/profile/main.json`, `src/content/images/*.json`, `src/content/clients/*.json` and `src/content/site/main.json`. JSON is validated by the Zod schemas in `src/lib/content-schemas.ts`. Set `showMeasurements` to false to hide the measurement blocks on Fashion and the comp card.

Missing gray seed images are generated at 1440×1920 at build time; existing source files are preserved. Every source photograph referenced by the image collection must be portrait and defaults to a 1440px minimum long edge. The homepage Fashion portrait uses an explicit `minimumLongEdge: 1402` exception. The owner-requested square photo for Fashion card 01 sets `minimumLongEdge: 1254` and `allowSquareSource: true`; it uses the shared 3:4 cover frame and appears uncropped in the lightbox. Card 02 uses a native 960×1280 WebP converted locally from the supplied HEIC, with `minimumLongEdge: 1280`. Card 04 uses the replacement native 1052×1600 WhatsApp portrait and meets the default 1440px minimum. Other entries retain portrait orientation and the 1440px default. Unreferenced files in `assests/` are private inputs, are not published and do not block the build. The build reports offending filenames and stops if these requirements fail.

To replace a photo, place it under `public/images/` and update its collection entry’s `src`, `alt`, `width` and `height` with the original dimensions. Alternatively, place the original under `assests/`, set `source` to that local path, and use a WebP `src` under `/images/`; the build creates that public copy. Set `focalPoint` to `{ "x": 50, "y": 20 }` or adjust the percentage coordinates to keep the face in view. Omitted focal points default to 50% horizontally and 20% vertically. Source originals retain their native ratio; display frames use the shared 3:4 ratio and cover fit.

The build generates WebP srcsets at widths 480, 720, 960 and 1440, and overwrites the generated `share.jpg` and `share-fashion.jpg` social cards. Social cards contain the full featured portrait on the matching solid theme background. Do not edit generated variants or social cards directly. The supplied 941px-wide photographs satisfy the long-edge minimum; larger srcset variants are resampled without adding detail. The lightbox uses native originals and does not upscale.

The split-entry page retains its earlier 360px desktop and 320px mobile portrait sizes. Fashion uses four columns on desktop, three on tablet and two on mobile; alternate tiles have a reserved 56px vertical offset above the mobile breakpoint. The Commercial mobile portrait precedes the copy. Comp-card photos retain 3:4 frames in screen and A4 print layouts.

Set `SITE_URL` to the production HTTPS origin when building. The default is `https://portfolio.example`.

## Shoot galleries

Fashion card 03 contains the supplied Instagram reel and three local campaign photos. Card 04 contains two House Of Kashmir reels in order, DJoNIKPzgCA and DIloWv_zD4U, with the supplied WhatsApp image as its cover and local preview, a three-dot marker and previous/next controls. A three-dot marker appears automatically when a card has more than one item. Each card opens its own media sequence; arrows, keyboard navigation, Escape and focus restoration work within that shoot. Cards containing one photo show that photo alone.

The first Commercial gallery card opens three Summet Jewellers reels (`Dgu35qKuoEl`, `Dg9avHBoBS7`, then `DffJdxroixo`). The second contains the supplied Chaitanya Business Park reels (`DVyG8GDjOk7`, then `DWf8h80DFYM`) with previous/next navigation and a three-dot multi-item marker. The third card contains the Chaitanya Greens reels (`DaF3UIdjr84`, then `DZRWztGTGzi`) with the same navigation and three-dot marker. The fourth card opens The Barn Villa reel (`Dcr9tdhI7hR`). All four cards use the same `MediaLightbox.astro` component and click-to-load player as Fashion. The first card uses the supplied portrait as its thumbnail and as the preview for all three reels.

Set optional `media` on an image entry to an ordered array of `{ "type": "image", "imageId": "look-03" }` and `{ "type": "instagram", "url": "https://www.instagram.com/reel/DHxaBq4R6z9/" }` entries. Image references must exist in the image collection; an unknown reference fails the build. Reel URLs must use the canonical HTTPS Instagram reel format with no tracking query. Supporting photos remain separate non-featured image entries, so they do not create extra grid tiles.

Set optional `reelPosterId` to an image entry ID to give the reel its own preview without changing the card cover or adding a gallery item. Card 03 uses the supplied Pasted image as that preview; omitting the field uses the card cover. Play loads the Instagram iframe; navigating away or closing removes it to stop playback. The original Instagram link remains available as a fallback. No Instagram embed script is loaded on the portfolio itself. The live embed returned HTTP 200 and rendered the campaign preview during verification; complete video playback was not verified.

## Contact form

The site makes no external requests on page load or while viewing local photographs. A normal user-initiated form POST and the owner-requested click-to-load Instagram reel are the exceptions. No client fetch, site analytics, site cookies, remote fonts or hotlinked portfolio photos are used. Instagram controls requests and browser data within its embedded player after Play is pressed.

The booking form posts to [FormSubmit](https://formsubmit.co/) using the profile’s `bookingEmail`. Confirm the activation email after the first submission. FormSubmit handles spam checks and shows its own confirmation page. The recipient is visible in the form action. To hide the address, set `FORM_ENDPOINT` to the alias URL from FormSubmit, remove `bookingEmail` from the profile and rebuild.

A build-time `FORM_ENDPOINT` overrides the profile address. Use a public HTTPS endpoint without credentials. If both settings are absent the form validates inputs but sends nothing. The optional server below is for custom delivery.

The provided handler exports `handleForm(request, env)` from `src/lib/form-handler.ts`. The Node adapter runs with `npm run form:serve` and listens on `127.0.0.1:8787/contact`; put it behind an HTTPS reverse proxy for production. Configure `FORM_ALLOWED_ORIGIN` to the exact portfolio origin and `FORM_UPSTREAM_URL` to a private, trusted form delivery provider endpoint. The upstream must accept URL-encoded form fields and return a successful status only after accepting the enquiry. Configure transport, abuse limits and delivery with that provider. The handler uses no persistence or request logging and returns success only after a successful upstream response. Restart it after environment changes. Keep `FORM_UPSTREAM_URL` on the server only.

FormSubmit works with the static site. Deploy the separate handler only if you need the project’s own server-side validation.

## Verification

Run `npm run build`, `npx astro check`, `npm run lint`, `npm test`, `npm run test:e2e`, `npm run audit:source`, and `npm run audit:lighthouse`. Browser tests use installed Chrome and always start a fresh build preview on port 4323, separate from the dev server on port 4321. Lighthouse uses installed macOS Chrome by default; `CHROME_PATH` can select another executable. Reports are written to `reports/`; responsive screenshots cover every page at 360, 768 and 1440 pixels. The comp-card test writes a one-page A4 PDF.

All explicit portfolio routes, including the directly opened `/404` preview, return HTTP 200. Unknown URLs serve the custom 404 page with HTTP 404. The print button opens the browser’s print dialog; choose Save as PDF. Printed headers and footers are browser settings and may need disabling.
